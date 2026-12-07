import { z } from 'zod';
import { AnxietyLogSchema } from '@/domain/anxiety-log';
import { LogIdSchema, PatientIdSchema, PsychologistIdSchema } from '@/domain/ids';
import { BoardSnapshotSchema } from '@/domain/schema-board';
import { ShutdownLogSchema } from '@/domain/shutdown-log';
import type { User } from '@/domain/user';
import { newId } from '@/lib/id';
import { err, ok } from '@/lib/result';
import type { Repositories } from '../repositories';
import { readValidated, write } from './local-store';

const ANXIETY_KEY = 'psi.logs.anxiety';
const SHUTDOWN_KEY = 'psi.logs.shutdown';
const USERS_KEY = 'psi.users.registered';
const RegisteredSchema = z.object({ emails: z.array(z.string()), crps: z.array(z.string()) });

/** Implementação local para desenvolvimento e demonstração (sem servidor). */
export function createMemoryRepositories(): Repositories {
  return {
    auth: {
      signUp(input) {
        const registered = readValidated(USERS_KEY, RegisteredSchema, { emails: [], crps: [] });
        if (registered.emails.includes(input.email)) return Promise.resolve(err({ kind: 'email_em_uso' }));
        const createdAt = new Date().toISOString();
        let user: User;
        if (input.role === 'psicologo') {
          if (registered.crps.includes(input.crp.formatted)) return Promise.resolve(err({ kind: 'crp_em_uso' }));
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
        return Promise.resolve(ok(user));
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
    messages: { list: () => Promise.resolve([]) },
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

/** Paciente de demonstração usado pelas telas enquanto não há login real. */
export const DEMO_PATIENT_ID = PatientIdSchema.parse('5b1f6b3e-2f4a-4c1e-9a77-0d7e2c9b1a10');
