import type { AnxietyLog, AnxietyLogDraft } from '@/domain/anxiety-log';
import type { ClinicalNote } from '@/domain/clinical-note';
import type { PatientId } from '@/domain/ids';
import type { Message } from '@/domain/message';
import type { BoardSnapshot } from '@/domain/schema-board';
import type { ShutdownLog, ShutdownLogDraft } from '@/domain/shutdown-log';
import type { Signup, User } from '@/domain/user';
import type { Result } from '@/lib/result';

/**
 * Contratos da camada de dados. A UI depende destas interfaces, nunca de
 * uma implementação concreta (memória hoje, Supabase depois).
 */
export type SignupError =
  | { readonly kind: 'email_em_uso' }
  | { readonly kind: 'crp_em_uso' }
  | { readonly kind: 'falha_de_rede'; readonly detail: string };

export interface AuthRepository {
  signUp(input: Signup): Promise<Result<User, SignupError>>;
}

export interface LogRepository {
  saveAnxietyLog(patientId: PatientId, draft: AnxietyLogDraft): Promise<AnxietyLog>;
  saveShutdownLog(patientId: PatientId, draft: ShutdownLogDraft): Promise<ShutdownLog>;
  listAnxietyLogs(patientId: PatientId): Promise<AnxietyLog[]>;
  listShutdownLogs(patientId: PatientId): Promise<ShutdownLog[]>;
}

export interface MessageRepository {
  list(patientId: PatientId): Promise<Message[]>;
}

export interface NoteRepository {
  list(patientId: PatientId): Promise<ClinicalNote[]>;
}

export interface BoardRepository {
  load(key: string): Promise<BoardSnapshot | null>;
  save(key: string, snapshot: BoardSnapshot): Promise<void>;
}

export interface Repositories {
  readonly auth: AuthRepository;
  readonly logs: LogRepository;
  readonly messages: MessageRepository;
  readonly notes: NoteRepository;
  readonly boards: BoardRepository;
}
