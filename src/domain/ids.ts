import { z } from 'zod';

/**
 * IDs com "marca" (branded types): impede trocar um PatientId por um
 * PsychologistId por engano, mesmo sendo ambos strings em tempo de execução.
 */
export const UserIdSchema = z.uuid().brand<'UserId'>();
export const PatientIdSchema = z.uuid().brand<'PatientId'>();
export const PsychologistIdSchema = z.uuid().brand<'PsychologistId'>();
export const LogIdSchema = z.uuid().brand<'LogId'>();
export const NoteIdSchema = z.uuid().brand<'NoteId'>();
export const MessageIdSchema = z.uuid().brand<'MessageId'>();
export const BoardIdSchema = z.uuid().brand<'BoardId'>();

export type UserId = z.infer<typeof UserIdSchema>;
export type PatientId = z.infer<typeof PatientIdSchema>;
export type PsychologistId = z.infer<typeof PsychologistIdSchema>;
export type LogId = z.infer<typeof LogIdSchema>;
export type NoteId = z.infer<typeof NoteIdSchema>;
export type MessageId = z.infer<typeof MessageIdSchema>;
export type BoardId = z.infer<typeof BoardIdSchema>;

export const IsoDateTimeSchema = z.iso.datetime({ offset: true });
export type IsoDateTime = z.infer<typeof IsoDateTimeSchema>;
