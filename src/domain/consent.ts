import { z } from 'zod';
import { IsoDateTimeSchema } from './ids';

/**
 * Termo de consentimento versionado.
 *
 * - Cada papel (paciente, psicóloga) tem o seu termo.
 * - Cláusulas "destacadas" exigem marcação própria (LGPD art. 11, I: consentimento
 *   específico e destacado para dado sensível); as "gerais" são aceitas pela
 *   confirmação final; as "opcionais" podem ser recusadas sem perder o acesso.
 * - Caixas abertas (anotações) ficam fora do aceite: o aceite é imutável,
 *   as anotações podem ser editadas a qualquer momento.
 * - Cada aceite guarda a versão e o hash SHA-256 do texto exato que foi exibido.
 */
export const CONSENT_AUDIENCES = ['paciente', 'psicologo'] as const;
export type ConsentAudience = (typeof CONSENT_AUDIENCES)[number];
export const ConsentAudienceSchema = z.enum(CONSENT_AUDIENCES);

export type ClauseAcceptance = 'destacado' | 'geral' | 'opcional';

export interface ConsentClause {
  readonly id: string;
  readonly title: string;
  readonly paragraphs: readonly string[];
  readonly acceptance: ClauseAcceptance;
  /** Texto da marcação, para cláusulas destacadas e opcionais. */
  readonly checkboxLabel?: string;
  /** Fundamento normativo, exibido em letra menor. */
  readonly basis?: string;
}

/** Quem pode ler o que foi escrito numa caixa aberta. */
export type NoteVisibility = 'somente_eu' | 'psicologa_vinculada';

export interface ConsentNoteField {
  readonly id: string;
  readonly label: string;
  readonly hint: string;
  readonly maxLength: number;
  readonly visibility: NoteVisibility;
}

export interface ConsentTerm {
  readonly audience: ConsentAudience;
  readonly version: string;
  /** Data (AAAA-MM-DD) a partir da qual esta versão vale. */
  readonly effectiveFrom: string;
  readonly title: string;
  /** Resumo em linguagem simples, mostrado antes do texto completo. */
  readonly summary: readonly string[];
  readonly clauses: readonly ConsentClause[];
  readonly noteFields: readonly ConsentNoteField[];
  /** Enquanto for rascunho, a interface avisa que o texto aguarda revisão jurídica. */
  readonly reviewStatus: 'rascunho_revisao_juridica' | 'revisado';
}

export const requiredClauseIds = (term: ConsentTerm): string[] =>
  term.clauses.filter((c) => c.acceptance === 'destacado').map((c) => c.id);

export const optionalClauseIds = (term: ConsentTerm): string[] =>
  term.clauses.filter((c) => c.acceptance === 'opcional').map((c) => c.id);

/* ---------------- Decisão do usuário (formulário) ---------------- */

/** Quem aceita pelo paciente: ele próprio ou o responsável legal (LGPD art. 14). */
export const REPRESENTATIONS = ['proprio', 'responsavel_legal'] as const;
export type Representation = (typeof REPRESENTATIONS)[number];

const ClauseMarksSchema = z.record(z.string(), z.boolean());
const NotesSchema = z.record(z.string(), z.string());

const DecisionShape = {
  termVersion: z.string(),
  generalAccepted: z.boolean(),
  clauses: ClauseMarksSchema,
  notes: NotesSchema,
  representation: z.enum(REPRESENTATIONS),
  guardianName: z.string(),
};

/**
 * Validação da decisão contra o termo exibido: versão certa, cláusulas
 * destacadas marcadas, nenhuma cláusula ou caixa desconhecida, limites de texto
 * e, se for o responsável legal quem aceita, o nome dele.
 */
export function consentDecisionSchema(term: ConsentTerm) {
  const known = new Set(term.clauses.map((c) => c.id));
  const required = requiredClauseIds(term);
  const fields = new Map(term.noteFields.map((f) => [f.id, f]));

  return z.object(DecisionShape).superRefine((value, ctx) => {
    if (value.termVersion !== term.version) {
      ctx.addIssue({ code: 'custom', path: ['termVersion'], message: 'O termo foi atualizado. Recarregue a página para ler a versão atual.' });
    }
    if (!value.generalAccepted) {
      ctx.addIssue({ code: 'custom', path: ['generalAccepted'], message: 'Para criar a conta, confirme que leu e aceita o termo.' });
    }
    for (const id of required) {
      if (value.clauses[id] !== true) {
        ctx.addIssue({ code: 'custom', path: ['clauses', id], message: 'Esta autorização é necessária para usar o app.' });
      }
    }
    for (const id of Object.keys(value.clauses)) {
      if (!known.has(id)) ctx.addIssue({ code: 'custom', path: ['clauses', id], message: 'Cláusula desconhecida.' });
    }
    for (const [id, text] of Object.entries(value.notes)) {
      const field = fields.get(id);
      if (field === undefined) ctx.addIssue({ code: 'custom', path: ['notes', id], message: 'Campo desconhecido.' });
      else if (text.length > field.maxLength) {
        ctx.addIssue({ code: 'custom', path: ['notes', id], message: `Use no máximo ${String(field.maxLength)} caracteres.` });
      }
    }
    if (term.audience === 'psicologo' && value.representation !== 'proprio') {
      ctx.addIssue({ code: 'custom', path: ['representation'], message: 'A conta profissional é sempre pessoal.' });
    }
    if (value.representation === 'responsavel_legal' && value.guardianName.trim().length < 3) {
      ctx.addIssue({ code: 'custom', path: ['guardianName'], message: 'Informe o nome completo do(a) responsável legal.' });
    }
  });
}

export type ConsentDecision = z.output<ReturnType<typeof consentDecisionSchema>>;

/** Decisão inicial do formulário: nada marcado, opcionais desligadas. */
export function emptyDecision(term: ConsentTerm): ConsentDecision {
  return {
    termVersion: term.version,
    generalAccepted: false,
    clauses: Object.fromEntries(term.clauses.filter((c) => c.acceptance !== 'geral').map((c) => [c.id, false])),
    notes: Object.fromEntries(term.noteFields.map((f) => [f.id, ''])),
    representation: 'proprio',
    guardianName: '',
  };
}

/* ---------------- Registros (persistidos) ---------------- */

const Sha256Schema = z.string().regex(/^[0-9a-f]{64}$/);

/** Aceite: imutável. Mudanças nas opcionais geram um novo registro. */
export const ConsentRecordSchema = z.object({
  id: z.uuid(),
  subjectId: z.uuid(),
  audience: ConsentAudienceSchema,
  kind: z.enum(['aceite', 'alteracao_opcionais']),
  termVersion: z.string(),
  termHash: Sha256Schema,
  clauses: ClauseMarksSchema,
  representation: z.enum(REPRESENTATIONS),
  guardianName: z.string().nullable(),
  recordedAt: IsoDateTimeSchema,
});
export type ConsentRecord = z.output<typeof ConsentRecordSchema>;

export const ConsentRevocationSchema = z.object({
  id: z.uuid(),
  subjectId: z.uuid(),
  audience: ConsentAudienceSchema,
  revokedAt: IsoDateTimeSchema,
  reason: z.string().max(2000),
});
export type ConsentRevocation = z.output<typeof ConsentRevocationSchema>;

export const ConsentNotesSchema = z.object({
  subjectId: z.uuid(),
  audience: ConsentAudienceSchema,
  notes: NotesSchema,
  updatedAt: IsoDateTimeSchema,
});
export type ConsentNotes = z.output<typeof ConsentNotesSchema>;

export type ConsentStatus =
  | { readonly kind: 'sem_aceite' }
  | { readonly kind: 'vigente'; readonly record: ConsentRecord }
  | { readonly kind: 'versao_anterior'; readonly record: ConsentRecord }
  | { readonly kind: 'revogado'; readonly record: ConsentRecord; readonly revocation: ConsentRevocation };

/**
 * Situação atual a partir do histórico: vale o registro mais recente; uma
 * revogação posterior a ele encerra o consentimento até um novo aceite.
 */
export function consentStatus(
  term: ConsentTerm,
  records: readonly ConsentRecord[],
  revocations: readonly ConsentRevocation[],
): ConsentStatus {
  const time = (iso: string): number => Date.parse(iso);
  const latest = records
    .filter((r) => r.audience === term.audience)
    .reduce<ConsentRecord | null>((acc, r) => (acc === null || time(r.recordedAt) >= time(acc.recordedAt) ? r : acc), null);
  if (latest === null) return { kind: 'sem_aceite' };
  const revocation = revocations
    .filter((v) => v.audience === term.audience && time(v.revokedAt) >= time(latest.recordedAt))
    .at(-1);
  if (revocation !== undefined) return { kind: 'revogado', record: latest, revocation };
  return latest.termVersion === term.version ? { kind: 'vigente', record: latest } : { kind: 'versao_anterior', record: latest };
}

/* ---------------- Hash do texto exibido ---------------- */

/** JSON com chaves ordenadas: o mesmo termo gera sempre o mesmo texto. */
export function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonicalJson(v)}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

/** SHA-256 (hex) do termo inteiro. Guardado em cada aceite como prova do texto lido. */
export async function hashTerm(term: ConsentTerm): Promise<string> {
  const bytes = new TextEncoder().encode(canonicalJson(term));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

/* ---------------- Pedidos do titular (LGPD art. 18) ---------------- */

export const RIGHTS_REQUEST_KINDS = ['acesso', 'copia', 'correcao', 'exclusao_conta'] as const;
export type RightsRequestKind = (typeof RIGHTS_REQUEST_KINDS)[number];

export const RIGHTS_REQUEST_LABELS: Readonly<Record<RightsRequestKind, string>> = {
  acesso: 'Saber quais dados meus são tratados',
  copia: 'Receber uma cópia dos meus dados',
  correcao: 'Corrigir dados',
  exclusao_conta: 'Excluir minha conta',
};

export const RightsRequestSchema = z.object({
  id: z.uuid(),
  subjectId: z.uuid(),
  audience: ConsentAudienceSchema,
  kind: z.enum(RIGHTS_REQUEST_KINDS),
  detail: z.string().max(2000),
  status: z.enum(['recebido', 'em_andamento', 'concluido']),
  requestedAt: IsoDateTimeSchema,
});
export type RightsRequest = z.output<typeof RightsRequestSchema>;
