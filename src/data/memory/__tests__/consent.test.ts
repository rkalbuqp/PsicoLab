import { beforeEach, describe, expect, it } from 'vitest';
import { hashTerm } from '@/domain/consent';
import { PATIENT_TERM } from '@/domain/consent-texts';
import { acceptedDecision } from '@/domain/__tests__/consent-fixtures';
import { PatientIdSchema } from '@/domain/ids';
import type { ConsentSubject } from '../../repositories';
import { createMemoryConsentRepository } from '../consent';

/** localStorage mínimo para rodar no Node. */
class MemoryStorage {
  private readonly data = new Map<string, string>();
  getItem(key: string): string | null { return this.data.get(key) ?? null; }
  setItem(key: string, value: string): void { this.data.set(key, value); }
}

const subject: ConsentSubject = { audience: 'paciente', id: PatientIdSchema.parse('11111111-1111-4111-8111-111111111111') };

describe('repositório de consentimento (memória)', () => {
  beforeEach(() => { Object.defineProperty(globalThis, 'localStorage', { value: new MemoryStorage(), configurable: true }); });

  it('grava aceite com versão e hash do texto exibido, e as caixas abertas', async () => {
    const repo = createMemoryConsentRepository();
    const decision = { ...acceptedDecision(PATIENT_TERM), notes: { para_a_psicologa: '  Prefiro mensagens.  ', duvidas_ressalvas: '' } };
    const record = await repo.accept(subject, decision);
    expect(record.termHash).toBe(await hashTerm(PATIENT_TERM));
    const state = await repo.state(subject);
    expect(state.status.kind).toBe('vigente');
    expect(state.notes).toEqual({ para_a_psicologa: 'Prefiro mensagens.' });
  });

  it('opcionais geram novo registro sem apagar o anterior; destacadas não mudam por aqui', async () => {
    const repo = createMemoryConsentRepository();
    await repo.accept(subject, acceptedDecision(PATIENT_TERM));
    const updated = await repo.updateOptional(subject, { lembretes: true, dados_sensiveis: false });
    expect(updated?.clauses.lembretes).toBe(true);
    expect(updated?.clauses.dados_sensiveis).toBe(true);
    expect((await repo.state(subject)).history.map((r) => r.kind)).toEqual(['aceite', 'alteracao_opcionais']);
  });

  it('depois de revogar, não aceita mudança de opcionais até novo aceite', async () => {
    const repo = createMemoryConsentRepository();
    await repo.accept(subject, acceptedDecision(PATIENT_TERM));
    await repo.revoke(subject, 'quero pausar');
    expect((await repo.state(subject)).status.kind).toBe('revogado');
    expect(await repo.updateOptional(subject, { lembretes: true })).toBeNull();
  });
});
