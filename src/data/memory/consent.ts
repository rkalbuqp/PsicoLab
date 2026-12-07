import { z } from 'zod';
import {
  ConsentNotesSchema, ConsentRecordSchema, ConsentRevocationSchema, RightsRequestSchema, consentStatus, hashTerm, optionalClauseIds,
  type ConsentNotes, type ConsentRecord, type ConsentRevocation, type RightsRequest,
} from '@/domain/consent';
import { TERMS } from '@/domain/consent-texts';
import { newId } from '@/lib/id';
import type { ConsentRepository, ConsentSubject } from '../repositories';
import { readValidated, write } from './local-store';

const RECORDS_KEY = 'psi.consent.records';
const REVOCATIONS_KEY = 'psi.consent.revocations';
const NOTES_KEY = 'psi.consent.notes';
const REQUESTS_KEY = 'psi.consent.requests';

const readRecords = (): ConsentRecord[] => readValidated(RECORDS_KEY, z.array(ConsentRecordSchema), []);
const readRevocations = (): ConsentRevocation[] => readValidated(REVOCATIONS_KEY, z.array(ConsentRevocationSchema), []);
const readRequests = (): RightsRequest[] => readValidated(REQUESTS_KEY, z.array(RightsRequestSchema), []);
const readNotes = (): ConsentNotes[] => readValidated(NOTES_KEY, z.array(ConsentNotesSchema), []);

interface Owned { readonly subjectId: string; readonly audience: string }
const mine = (s: ConsentSubject) => (x: Owned): boolean => x.subjectId === s.id && x.audience === s.audience;

/** Guarda só caixas conhecidas e com texto; o resto é descartado. */
function cleanNotes(subject: ConsentSubject, notes: Readonly<Record<string, string>>): Record<string, string> {
  const ids = new Set(TERMS[subject.audience].noteFields.map((f) => f.id));
  return Object.fromEntries(Object.entries(notes).map(([k, v]) => [k, v.trim()] as const).filter(([k, v]) => ids.has(k) && v.length > 0));
}

function saveNotes(subject: ConsentSubject, notes: Readonly<Record<string, string>>): void {
  const entry: ConsentNotes = { subjectId: subject.id, audience: subject.audience, notes: cleanNotes(subject, notes), updatedAt: new Date().toISOString() };
  write(NOTES_KEY, [...readNotes().filter((n) => !mine(subject)(n)), entry]);
}

/** Acrescenta um registro (append-only), com o hash do texto atual do termo. */
async function appendRecord(subject: ConsentSubject, data: Pick<ConsentRecord, 'kind' | 'clauses' | 'representation' | 'guardianName'>): Promise<ConsentRecord> {
  const term = TERMS[subject.audience];
  const record = ConsentRecordSchema.parse({
    id: newId(), subjectId: subject.id, audience: subject.audience, termVersion: term.version,
    termHash: await hashTerm(term), recordedAt: new Date().toISOString(), ...data,
  });
  write(RECORDS_KEY, [...readRecords(), record]);
  return record;
}

export function createMemoryConsentRepository(): ConsentRepository {
  return {
    state(subject) {
      const history = readRecords().filter(mine(subject));
      const revocations = readRevocations().filter(mine(subject));
      const notes = readNotes().find(mine(subject));
      return Promise.resolve({
        status: consentStatus(TERMS[subject.audience], history, revocations),
        history, revocations,
        notes: notes?.notes ?? {},
        notesUpdatedAt: notes?.updatedAt ?? null,
        requests: readRequests().filter(mine(subject)),
      });
    },
    async accept(subject, decision) {
      const record = await appendRecord(subject, {
        kind: 'aceite',
        clauses: decision.clauses,
        representation: decision.representation,
        guardianName: decision.representation === 'responsavel_legal' ? decision.guardianName.trim() : null,
      });
      saveNotes(subject, decision.notes);
      return record;
    },
    async updateOptional(subject, optional) {
      const term = TERMS[subject.audience];
      const status = consentStatus(term, readRecords().filter(mine(subject)), readRevocations().filter(mine(subject)));
      if (status.kind !== 'vigente') return null;
      const allowed = new Set(optionalClauseIds(term));
      const changes = Object.fromEntries(Object.entries(optional).filter(([k]) => allowed.has(k)));
      return appendRecord(subject, {
        kind: 'alteracao_opcionais',
        clauses: { ...status.record.clauses, ...changes },
        representation: status.record.representation,
        guardianName: status.record.guardianName,
      });
    },
    saveNotes(subject, notes) {
      saveNotes(subject, notes);
      return Promise.resolve();
    },
    revoke(subject, reason) {
      const revocation = ConsentRevocationSchema.parse({
        id: newId(), subjectId: subject.id, audience: subject.audience, revokedAt: new Date().toISOString(), reason: reason.trim().slice(0, 2000),
      });
      write(REVOCATIONS_KEY, [...readRevocations(), revocation]);
      return Promise.resolve(revocation);
    },
    requestRight(subject, kind, detail) {
      const request = RightsRequestSchema.parse({
        id: newId(), subjectId: subject.id, audience: subject.audience, kind, detail: detail.trim().slice(0, 2000),
        status: 'recebido', requestedAt: new Date().toISOString(),
      });
      write(REQUESTS_KEY, [...readRequests(), request]);
      return Promise.resolve(request);
    },
  };
}
