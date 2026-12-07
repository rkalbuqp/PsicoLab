import { z } from 'zod';
import { IsoDateTimeSchema, NoteIdSchema, PatientIdSchema, PsychologistIdSchema } from './ids';

/**
 * Anotação clínica composta de blocos: texto livre, campos rotulados
 * pelo próprio profissional e listas. Visível apenas ao psicólogo autor.
 */
export const NoteBlockSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('texto_livre'), id: z.string(), text: z.string().max(20000) }),
  z.object({ type: z.literal('campo'), id: z.string(), label: z.string().min(1).max(120), value: z.string().max(4000) }),
  z.object({ type: z.literal('lista'), id: z.string(), label: z.string().min(1).max(120), items: z.array(z.string().max(500)) }),
]);

export const ClinicalNoteSchema = z.object({
  id: NoteIdSchema,
  patientId: PatientIdSchema,
  authorId: PsychologistIdSchema,
  kind: z.enum(['sessao', 'evolucao', 'livre']),
  sessionDate: z.iso.date().optional(),
  title: z.string().trim().max(160),
  blocks: z.array(NoteBlockSchema),
  createdAt: IsoDateTimeSchema,
  updatedAt: IsoDateTimeSchema,
});

export type NoteBlock = z.infer<typeof NoteBlockSchema>;
export type ClinicalNote = z.infer<typeof ClinicalNoteSchema>;
