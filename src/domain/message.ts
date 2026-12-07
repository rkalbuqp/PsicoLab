import { z } from 'zod';
import { IsoDateTimeSchema, LogIdSchema, MessageIdSchema, PatientIdSchema, PsychologistIdSchema } from './ids';

/** Anexo de contexto clínico: uma mensagem pode apontar para um registro. */
export const MessageAttachmentSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('registro_ansiedade'), logId: LogIdSchema }),
  z.object({ kind: z.literal('registro_shutdown'), logId: LogIdSchema }),
]);

export const MessageSchema = z.object({
  id: MessageIdSchema,
  patientId: PatientIdSchema,
  psychologistId: PsychologistIdSchema,
  author: z.enum(['paciente', 'psicologo']),
  body: z.string().trim().min(1).max(4000),
  attachment: MessageAttachmentSchema.optional(),
  sentAt: IsoDateTimeSchema,
  readAt: IsoDateTimeSchema.optional(),
});

export type MessageAttachment = z.infer<typeof MessageAttachmentSchema>;
export type Message = z.infer<typeof MessageSchema>;
