import type { AnxietyLog, AnxietyLogDraft } from '@/domain/anxiety-log';
import type { ConsentAudience, ConsentDecision, ConsentRecord, ConsentRevocation, ConsentStatus, RightsRequest, RightsRequestKind } from '@/domain/consent';
import type { ClinicalNote } from '@/domain/clinical-note';
import type { IsoDateTime, PatientId, PsychologistId } from '@/domain/ids';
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

/** Dono de um termo: o id do paciente ou da psicóloga, conforme o público. */
export type ConsentSubject =
  | { readonly audience: 'paciente'; readonly id: PatientId }
  | { readonly audience: 'psicologo'; readonly id: PsychologistId };

export interface ConsentState {
  readonly status: ConsentStatus;
  /** Histórico completo, do mais antigo ao mais recente. */
  readonly history: readonly ConsentRecord[];
  readonly revocations: readonly ConsentRevocation[];
  readonly notes: Readonly<Record<string, string>>;
  readonly notesUpdatedAt: IsoDateTime | null;
  readonly requests: readonly RightsRequest[];
}

/**
 * Consentimento: aceites e revogações só são acrescentados (nunca editados
 * nem apagados); as caixas abertas são editáveis pelo dono.
 */
export interface ConsentRepository {
  state(subject: ConsentSubject): Promise<ConsentState>;
  /** Grava o aceite com versão e hash do texto exibido; as anotações vão para as caixas abertas. */
  accept(subject: ConsentSubject, decision: ConsentDecision): Promise<ConsentRecord>;
  /** Muda só as cláusulas opcionais, gerando um novo registro. Exige consentimento vigente. */
  updateOptional(subject: ConsentSubject, optional: Readonly<Record<string, boolean>>): Promise<ConsentRecord | null>;
  saveNotes(subject: ConsentSubject, notes: Readonly<Record<string, string>>): Promise<void>;
  revoke(subject: ConsentSubject, reason: string): Promise<ConsentRevocation>;
  /** Pedido de titular (acesso, cópia, correção, exclusão). Prazo e resposta ficam com a equipe. */
  requestRight(subject: ConsentSubject, kind: RightsRequestKind, detail: string): Promise<RightsRequest>;
}

export type { ConsentAudience };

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
  readonly consent: ConsentRepository;
  readonly logs: LogRepository;
  readonly messages: MessageRepository;
  readonly notebook: NotebookRepository;
  readonly notes: NoteRepository;
  readonly boards: BoardRepository;
}
