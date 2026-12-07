import { describe, expect, it } from 'vitest';
import { parseCrp } from '../crp';
import { PsychologistSignupSchema, SignupSchema } from '../user';
import { emptyDecision } from '../consent';
import { PATIENT_TERM, PSYCHOLOGIST_TERM } from '../consent-texts';
import { acceptedDecision } from './consent-fixtures';

describe('parseCrp', () => {
  it.each([
    ['06/123456', 'SP', '06/123456'],
    ['CRP 06/123456', 'SP', '06/123456'],
    ['crp-6 012345', 'SP', '06/12345'],
    ['10/4567', 'AP', '10/4567'],
    ['24.98765', 'RO', '24/98765'],
  ] as const)('aceita %s em %s', (raw, uf, formatted) => {
    const r = parseCrp(raw, uf);
    expect(r.ok && r.value.formatted).toBe(formatted);
  });

  it('rejeita formato sem separador', () => {
    expect(parseCrp('06123456', 'SP')).toEqual({ ok: false, error: { kind: 'formato_invalido' } });
  });
  it('rejeita região inexistente', () => {
    expect(parseCrp('25/12345', 'SP')).toEqual({ ok: false, error: { kind: 'regiao_inexistente', region: '25' } });
  });
  it('rejeita UF fora da jurisdição', () => {
    const r = parseCrp('06/123456', 'RJ');
    expect(r.ok ? null : r.error.kind).toBe('uf_incompativel');
  });
  it('rejeita inscrição curta', () => {
    expect(parseCrp('06/0012', 'SP')).toEqual({ ok: false, error: { kind: 'inscricao_invalida' } });
  });
});

describe('cadastro', () => {
  const base = { displayName: 'Ana', email: 'ana@example.com', password: 'senhaforte1' };
  const patient = { ...base, role: 'paciente', consent: acceptedDecision(PATIENT_TERM) };
  const psychologist = { ...base, role: 'psicologo', consent: acceptedDecision(PSYCHOLOGIST_TERM) };

  it('psicólogo sem CRP é recusado', () => {
    const r = PsychologistSignupSchema.safeParse({ ...psychologist, uf: 'SP', crp: '' });
    expect(r.success).toBe(false);
  });
  it('psicólogo com CRP válido sai normalizado', () => {
    const r = SignupSchema.parse({ ...psychologist, uf: 'MG', crp: 'CRP 04/045678' });
    expect(r.role === 'psicologo' && r.crp.formatted).toBe('04/45678');
  });
  it('paciente não precisa de CRP', () => {
    expect(SignupSchema.safeParse(patient).success).toBe(true);
  });
  it('termo sem a cláusula de dados sensíveis bloqueia o cadastro', () => {
    const consent = { ...patient.consent, clauses: { ...patient.consent.clauses, dados_sensiveis: false } };
    const r = SignupSchema.safeParse({ ...patient, consent });
    expect(r.success ? [] : r.error.issues.map((i) => i.path.join('.'))).toEqual(['consent.clauses.dados_sensiveis']);
  });
});

describe('cadastro: erros simultâneos', () => {
  it('mostra erro de CRP × UF junto com os outros campos', () => {
    const r = PsychologistSignupSchema.safeParse({
      role: 'psicologo', displayName: '', email: '', password: '', uf: 'RJ', crp: '06/12345', consent: emptyDecision(PSYCHOLOGIST_TERM),
    });
    const paths = r.success ? [] : r.error.issues.map((i) => i.path[0]);
    expect(paths).toEqual(expect.arrayContaining(['displayName', 'email', 'password', 'consent', 'crp']));
  });
});
