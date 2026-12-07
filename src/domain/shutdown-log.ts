import { z } from 'zod';
import { DurationSchema } from './duration';
import { IsoDateTimeSchema, LogIdSchema, PatientIdSchema } from './ids';

export const SHUTDOWN_EPISODE_KINDS = ['shutdown', 'sobrecarga_sensorial', 'desregulacao'] as const;

export const SENSORY_TRIGGERS = [
  'som', 'luz', 'textura', 'toque', 'cheiro', 'temperatura', 'movimento_visual', 'multidao',
] as const;
export const LOAD_TRIGGERS = [
  'interacao_social', 'demanda_cognitiva', 'mudanca_de_rotina', 'imprevisto', 'cansaco', 'fome_ou_sede',
] as const;
export const EARLY_SIGNS = [
  'irritabilidade', 'dificuldade_de_falar', 'necessidade_de_isolar', 'stims_aumentaram',
  'dor_de_cabeca', 'visao_embaralhada', 'cansaco_subito', 'nao_conseguir_decidir',
] as const;
export const RECOVERY_STRATEGIES = [
  'ambiente_escuro', 'silencio_ou_abafador', 'peso_ou_pressao', 'stimming', 'deitar',
  'agua_ou_comida', 'objeto_de_conforto', 'interesse_especifico', 'ficar_sozinho', 'presenca_de_alguem',
] as const;
export const COMMUNICATION_DURING = ['falada', 'reduzida', 'escrita_ou_gestos', 'sem_comunicacao'] as const;
export const IMPACT_LEVELS = ['leve', 'moderado', 'intenso', 'incapacitante'] as const;

export type SensoryTrigger = (typeof SENSORY_TRIGGERS)[number];
export type LoadTrigger = (typeof LOAD_TRIGGERS)[number];
export type EarlySign = (typeof EARLY_SIGNS)[number];
export type RecoveryStrategy = (typeof RECOVERY_STRATEGIES)[number];
export type ImpactLevel = (typeof IMPACT_LEVELS)[number];

const FreeText = z.string().trim().max(2000);

export const ShutdownLogDraftSchema = z.object({
  episodeKind: z.enum(SHUTDOWN_EPISODE_KINDS),
  startedAt: IsoDateTimeSchema,
  triggers: z.object({
    sensory: z.array(z.enum(SENSORY_TRIGGERS)),
    load: z.array(z.enum(LOAD_TRIGGERS)),
    other: FreeText.optional(),
  }),
  earlySigns: z.array(z.enum(EARLY_SIGNS)),
  impact: z.enum(IMPACT_LEVELS),
  communicationDuring: z.enum(COMMUNICATION_DURING),
  duration: DurationSchema,
  recovery: z.object({
    strategies: z.array(z.enum(RECOVERY_STRATEGIES)),
    other: FreeText.optional(),
  }),
  /** Tempo até voltar ao estado habitual (baseline). */
  timeToBaseline: DurationSchema,
  notes: FreeText.optional(),
  shareWithPsychologist: z.boolean(),
});

export const ShutdownLogSchema = ShutdownLogDraftSchema.extend({
  id: LogIdSchema,
  patientId: PatientIdSchema,
  createdAt: IsoDateTimeSchema,
});

export type ShutdownLogDraftInput = z.input<typeof ShutdownLogDraftSchema>;
export type ShutdownLogDraft = z.output<typeof ShutdownLogDraftSchema>;
export type ShutdownLog = z.output<typeof ShutdownLogSchema>;
