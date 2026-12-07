import { describe, expect, it } from 'vitest';
import {
  canonicalJson, consentDecisionSchema, consentStatus, emptyDecision, hashTerm, optionalClauseIds, requiredClauseIds,
  type ConsentRecord, type ConsentRevocation,
} from '../consent';
import { PATIENT_TERM, PSYCHOLOGIST_TERM, TERMS } from '../consent-texts';
import { acceptedDecision } from './consent-fixtures';

const SUBJECT = '5b1f6b3e-2f4a-4c1e-9a77-0d7e2c9b1a10';

const record = (over: Partial<ConsentRecord>): ConsentRecord => ({
  id: crypto.randomUUID(), subjectId: SUBJECT, audience: 'paciente', kind: 'aceite', termVersion: PATIENT_TERM.version,
  termHash: 'a'.repeat(64), clauses: {}, representation: 'proprio', guardianName: null, recordedAt: '2026-12-01T10:00:00.000Z', ...over,
});
const revocation = (revokedAt: string): ConsentRevocation => ({ id: crypto.randomUUID(), subjectId: SUBJECT, audience: 'paciente', revokedAt, reason: '' });

describe('textos dos termos', () => {
  it.each(Object.values(TERMS))('$audience: ids únicos, destacadas e opcionais com marcação', (term) => {
    const ids = term.clauses.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(requiredClauseIds(term).length).toBeGreaterThanOrEqual(3);
    expect(optionalClauseIds(term).length).toBeGreaterThanOrEqual(1);
    for (const c of term.clauses) if (c.acceptance !== 'geral') expect(c.checkboxLabel).toBeTruthy();
    expect(term.noteFields.length).toBeGreaterThanOrEqual(2);
  });
  it('paciente: emergência, dados sensíveis e acesso da psicóloga são destacados', () => {
    expect(requiredClauseIds(PATIENT_TERM)).toEqual(['natureza_do_servico', 'dados_sensiveis', 'acesso_da_psicologa']);
  });
  it('caixas da psicóloga são privadas; as do paciente, lidas pela psicóloga vinculada', () => {
    expect(PSYCHOLOGIST_TERM.noteFields.every((f) => f.visibility === 'somente_eu')).toBe(true);
    expect(PATIENT_TERM.noteFields.every((f) => f.visibility === 'psicologa_vinculada')).toBe(true);
  });
  it('não cita nomes de abordagens teóricas', () => {
    const text = canonicalJson(TERMS).toLowerCase();
    for (const word of ['tcc', 'cognitivo', 'comportamental', 'psicanál', 'esquema', 'gestalt', 'sistêmic', 'dbt', 'act ']) {
      expect(text).not.toContain(word);
    }
  });
});

describe('decisão de consentimento', () => {
  const schema = consentDecisionSchema(PATIENT_TERM);
  it('aceita com as destacadas marcadas e opcionais recusadas', () => {
    expect(schema.safeParse(acceptedDecision(PATIENT_TERM)).success).toBe(true);
  });
  it('aponta cada cláusula destacada faltando e o aceite geral', () => {
    const r = schema.safeParse(emptyDecision(PATIENT_TERM));
    const paths = r.success ? [] : r.error.issues.map((i) => i.path.join('.'));
    expect(paths).toEqual(['generalAccepted', 'clauses.natureza_do_servico', 'clauses.dados_sensiveis', 'clauses.acesso_da_psicologa']);
  });
  it('recusa versão diferente da exibida', () => {
    expect(schema.safeParse({ ...acceptedDecision(PATIENT_TERM), termVersion: '0.9.0' }).success).toBe(false);
  });
  it('responsável legal precisa se identificar', () => {
    const d = { ...acceptedDecision(PATIENT_TERM), representation: 'responsavel_legal' as const };
    expect(schema.safeParse(d).success).toBe(false);
    expect(schema.safeParse({ ...d, guardianName: 'Maria Souza' }).success).toBe(true);
  });
  it('psicóloga não aceita por representação', () => {
    const d = { ...acceptedDecision(PSYCHOLOGIST_TERM), representation: 'responsavel_legal' as const, guardianName: 'Fulano de Tal' };
    expect(consentDecisionSchema(PSYCHOLOGIST_TERM).safeParse(d).success).toBe(false);
  });
  it('limita o tamanho das caixas abertas e recusa campos desconhecidos', () => {
    const d = acceptedDecision(PATIENT_TERM);
    expect(schema.safeParse({ ...d, notes: { para_a_psicologa: 'x'.repeat(2001) } }).success).toBe(false);
    expect(schema.safeParse({ ...d, notes: { inventado: 'oi' } }).success).toBe(false);
    expect(schema.safeParse({ ...d, notes: { para_a_psicologa: 'Prefiro mensagens a ligações.' } }).success).toBe(true);
  });
});

describe('situação do consentimento', () => {
  it('sem registro', () => {
    expect(consentStatus(PATIENT_TERM, [], []).kind).toBe('sem_aceite');
  });
  it('vigente, revogado e reaceito', () => {
    const first = record({});
    expect(consentStatus(PATIENT_TERM, [first], []).kind).toBe('vigente');
    const rev = revocation('2026-12-02T10:00:00.000Z');
    expect(consentStatus(PATIENT_TERM, [first], [rev]).kind).toBe('revogado');
    const again = record({ recordedAt: '2026-12-03T10:00:00.000Z' });
    expect(consentStatus(PATIENT_TERM, [first, again], [rev]).kind).toBe('vigente');
  });
  it('versão anterior pede novo aceite', () => {
    expect(consentStatus(PATIENT_TERM, [record({ termVersion: '0.9.0' })], []).kind).toBe('versao_anterior');
  });
});

describe('hash do termo', () => {
  it('é estável e muda com qualquer vírgula', async () => {
    const a = await hashTerm(PATIENT_TERM);
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(await hashTerm(PATIENT_TERM)).toBe(a);
    expect(await hashTerm({ ...PATIENT_TERM, title: `${PATIENT_TERM.title},` })).not.toBe(a);
  });
  it('ignora a ordem das chaves', () => {
    expect(canonicalJson({ b: 1, a: [2, { d: 3, c: 4 }] })).toBe(canonicalJson({ a: [2, { c: 4, d: 3 }], b: 1 }));
  });
});
