import { z } from 'zod';
import { AttachmentSchema, MAX_ATTACHMENTS_PER_POST } from './attachment';
import { IsoDateTimeSchema, PatientIdSchema, PsychologistIdSchema } from './ids';

/**
 * Caderno compartilhado: um mural por paciente. O paciente escreve o seu
 * diário; a psicóloga publica documentos, referências e conteúdos que
 * julgue importantes. Os dois lados veem o caderno inteiro.
 */
export const ReferenceSchema = z.object({
  authors: z.string().trim().min(1, 'Informe a autoria.').max(300),
  title: z.string().trim().min(1, 'Informe o título.').max(400),
  year: z.string().trim().regex(/^(\d{4})?$/, 'Ano com 4 dígitos.'),
  source: z.string().trim().max(300),
  url: z.union([z.literal(''), z.url({ protocol: /^https?$/, error: 'Use um link que comece com http:// ou https://.' })]),
});
export type Reference = z.infer<typeof ReferenceSchema>;

export const DiaryDraftSchema = z.object({
  title: z.string().trim().max(160),
  body: z.string().trim().min(1, 'Escreva alguma coisa antes de salvar.').max(20000),
});

export const PublicationDraftSchema = z
  .object({
    title: z.string().trim().min(1, 'Dê um título para a publicação.').max(160),
    body: z.string().trim().max(20000),
    references: z.array(ReferenceSchema).max(30),
  });

const EntryBase = {
  id: z.string().min(1),
  patientId: PatientIdSchema,
  createdAt: IsoDateTimeSchema,
};

export const NotebookEntrySchema = z.discriminatedUnion('author', [
  z.object({
    ...EntryBase,
    author: z.literal('paciente'),
    title: z.string().max(160),
    body: z.string().max(20000),
  }),
  z.object({
    ...EntryBase,
    author: z.literal('psicologo'),
    psychologistId: PsychologistIdSchema,
    title: z.string().max(160),
    body: z.string().max(20000),
    attachments: z.array(AttachmentSchema).max(MAX_ATTACHMENTS_PER_POST),
    references: z.array(ReferenceSchema),
  }),
]);

export type DiaryDraftInput = z.input<typeof DiaryDraftSchema>;
export type DiaryDraft = z.output<typeof DiaryDraftSchema>;
export type PublicationDraftInput = z.input<typeof PublicationDraftSchema>;
export type PublicationDraft = z.output<typeof PublicationDraftSchema>;
export type NotebookEntry = z.infer<typeof NotebookEntrySchema>;
export type DiaryEntry = Extract<NotebookEntry, { author: 'paciente' }>;
export type Publication = Extract<NotebookEntry, { author: 'psicologo' }>;

/** Formata a referência num estilo simples e legível (autoria. título. fonte, ano). */
export function formatReference(r: Reference): string {
  const parts = [r.authors, r.title, r.source].filter((p) => p.length > 0);
  return `${parts.join('. ')}${r.year.length > 0 ? `, ${r.year}` : ''}.`;
}
