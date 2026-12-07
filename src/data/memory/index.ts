import { z } from 'zod';
import { AnxietyLogSchema } from '@/domain/anxiety-log';
import { classifyFile, type Attachment } from '@/domain/attachment';
import { LogIdSchema, MessageIdSchema, PatientIdSchema, PsychologistIdSchema } from '@/domain/ids';
import { MessageSchema } from '@/domain/message';
import { NotebookEntrySchema, type DiaryEntry, type NotebookEntry, type Publication } from '@/domain/notebook';
import { BoardSnapshotSchema } from '@/domain/schema-board';
import { ShutdownLogSchema } from '@/domain/shutdown-log';
import type { User } from '@/domain/user';
import { newId } from '@/lib/id';
import { err, ok } from '@/lib/result';
import type { Repositories } from '../repositories';
import { getBlob, putBlob } from './blob-store';
import { createMemoryConsentRepository } from './consent';
import { readValidated, write } from './local-store';

const ANXIETY_KEY = 'psi.logs.anxiety';
const SHUTDOWN_KEY = 'psi.logs.shutdown';
const USERS_KEY = 'psi.users.registered';
const MESSAGES_KEY = 'psi.messages';
const NOTEBOOK_KEY = 'psi.notebook';

const newestFirst = <T extends { readonly createdAt: string }>(a: T, b: T): number => Date.parse(b.createdAt) - Date.parse(a.createdAt);
const readNotebook = (): NotebookEntry[] => readValidated(NOTEBOOK_KEY, z.array(NotebookEntrySchema), []);
const RegisteredSchema = z.object({ emails: z.array(z.string()), crps: z.array(z.string()) });

/** Implementação local para desenvolvimento e demonstração (sem servidor). */
export function createMemoryRepositories(): Repositories {
  const consent = createMemoryConsentRepository();
  return {
    consent,
    auth: {
      async signUp(input) {
        const registered = readValidated(USERS_KEY, RegisteredSchema, { emails: [], crps: [] });
        if (registered.emails.includes(input.email)) return err({ kind: 'email_em_uso' });
        const createdAt = new Date().toISOString();
        let user: User;
        if (input.role === 'psicologo') {
          if (registered.crps.includes(input.crp.formatted)) return err({ kind: 'crp_em_uso' });
          registered.crps.push(input.crp.formatted);
          user = {
            role: 'psicologo', id: PsychologistIdSchema.parse(newId()), email: input.email,
            displayName: input.displayName, createdAt, crp: input.crp, uf: input.uf, crpStatus: 'pendente',
          };
        } else {
          user = {
            role: 'paciente', id: PatientIdSchema.parse(newId()), email: input.email, displayName: input.displayName,
            createdAt, preferences: { reduceMotion: false, fontScale: 1, oneStepAtATime: true },
          };
        }
        registered.emails.push(input.email);
        write(USERS_KEY, registered);
        // O aceite nasce junto com a conta: mesma versão e hash do texto exibido no cadastro.
        await consent.accept(user.role === 'paciente' ? { audience: 'paciente', id: user.id } : { audience: 'psicologo', id: user.id }, input.consent);
        return ok(user);
      },
    },
    logs: {
      saveAnxietyLog(patientId, draft) {
        const log = AnxietyLogSchema.parse({ ...draft, id: LogIdSchema.parse(newId()), patientId, createdAt: new Date().toISOString() });
        write(ANXIETY_KEY, [...readValidated(ANXIETY_KEY, z.array(AnxietyLogSchema), []), log]);
        return Promise.resolve(log);
      },
      saveShutdownLog(patientId, draft) {
        const log = ShutdownLogSchema.parse({ ...draft, id: LogIdSchema.parse(newId()), patientId, createdAt: new Date().toISOString() });
        write(SHUTDOWN_KEY, [...readValidated(SHUTDOWN_KEY, z.array(ShutdownLogSchema), []), log]);
        return Promise.resolve(log);
      },
      listAnxietyLogs(patientId) {
        return Promise.resolve(readValidated(ANXIETY_KEY, z.array(AnxietyLogSchema), []).filter((l) => l.patientId === patientId));
      },
      listShutdownLogs(patientId) {
        return Promise.resolve(readValidated(SHUTDOWN_KEY, z.array(ShutdownLogSchema), []).filter((l) => l.patientId === patientId));
      },
    },
    messages: {
      list(patientId, psychologistId) {
        return Promise.resolve(
          readValidated(MESSAGES_KEY, z.array(MessageSchema), [])
            .filter((m) => m.patientId === patientId && m.psychologistId === psychologistId)
            .sort((a, b) => Date.parse(a.sentAt) - Date.parse(b.sentAt)),
        );
      },
      send({ patientId, psychologistId, author, body }) {
        const message = MessageSchema.parse({
          id: MessageIdSchema.parse(newId()), patientId, psychologistId, author, body, sentAt: new Date().toISOString(),
        });
        write(MESSAGES_KEY, [...readValidated(MESSAGES_KEY, z.array(MessageSchema), []), message]);
        return Promise.resolve(message);
      },
    },
    notebook: {
      list(patientId) {
        return Promise.resolve(readNotebook().filter((e) => e.patientId === patientId).sort(newestFirst));
      },
      listDiary(patientId) {
        return Promise.resolve(
          readNotebook().filter((e): e is DiaryEntry => e.author === 'paciente' && e.patientId === patientId).sort(newestFirst),
        );
      },
      addDiaryEntry(patientId, draft) {
        const entry: DiaryEntry = { id: newId(), patientId, author: 'paciente', title: draft.title, body: draft.body, createdAt: new Date().toISOString() };
        write(NOTEBOOK_KEY, [...readNotebook(), entry]);
        return Promise.resolve(entry);
      },
      async publish({ patientId, psychologistId, draft, files }) {
        const entryId = newId();
        const attachments: Attachment[] = [];
        for (const file of files) {
          const id = newId();
          const storageKey = `${patientId}/${entryId}/${id}-${file.name}`;
          await putBlob(storageKey, file);
          attachments.push({ id, name: file.name, mimeType: file.type, sizeBytes: file.size, kind: classifyFile(file.name, file.type), storageKey });
        }
        const entry: Publication = {
          id: entryId, patientId, psychologistId, author: 'psicologo', createdAt: new Date().toISOString(),
          title: draft.title, body: draft.body, references: draft.references, attachments,
        };
        write(NOTEBOOK_KEY, [...readNotebook(), entry]);
        return entry;
      },
      async attachmentUrl(storageKey) {
        const blob = await getBlob(storageKey);
        return blob === null ? null : URL.createObjectURL(blob);
      },
    },
    notes: { list: () => Promise.resolve([]) },
    boards: {
      load(key) {
        return Promise.resolve(readValidated(`psi.board.${key}`, BoardSnapshotSchema.nullable(), null));
      },
      save(key, snapshot) {
        write(`psi.board.${key}`, snapshot);
        return Promise.resolve();
      },
    },
  };
}

/** Paciente e psicóloga de demonstração, vinculados, enquanto não há login real. */
export const DEMO_PATIENT_ID = PatientIdSchema.parse('5b1f6b3e-2f4a-4c1e-9a77-0d7e2c9b1a10');
export const DEMO_PSYCHOLOGIST_ID = PsychologistIdSchema.parse('8c2d7e41-6a3b-4f0c-b9d2-3e1f5a6c7b80');
export const isDemoLinked = (patientId: string, psychologistId: string): boolean =>
  patientId === DEMO_PATIENT_ID && psychologistId === DEMO_PSYCHOLOGIST_ID;
