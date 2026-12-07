import type { AnxietyLog, AnxietyLogDraft } from '@/domain/anxiety-log';
import type { ClinicalNote } from '@/domain/clinical-note';
import type { PatientId, PsychologistId } from '@/domain/ids';
import type { Message } from '@/domain/message';
import type { DiaryDraft, DiaryEntry, NotebookEntry, Publication, PublicationDraft } from '@/domain/notebook';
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
  list(patientId: PatientId, psychologistId: PsychologistId): Promise<Message[]>;
  send(input: { patientId: PatientId; psychologistId: PsychologistId; author: Message['author']; body: string }): Promise<Message>;
}

export interface NotebookRepository {
  /** Caderno inteiro do paciente (diário + publicações), mais recente primeiro. */
  list(patientId: PatientId): Promise<NotebookEntry[]>;
  listDiary(patientId: PatientId): Promise<DiaryEntry[]>;
  addDiaryEntry(patientId: PatientId, draft: DiaryDraft): Promise<DiaryEntry>;
  /** Publica com anexos; os arquivos já devem ter passado por `validateFile`. */
  publish(input: { patientId: PatientId; psychologistId: PsychologistId; draft: PublicationDraft; files: readonly File[] }): Promise<Publication>;
  /** URL temporária para abrir/baixar um anexo; null se o arquivo não existe mais. */
  attachmentUrl(storageKey: string): Promise<string | null>;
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
  readonly notebook: NotebookRepository;
  readonly notes: NoteRepository;
  readonly boards: BoardRepository;
}
