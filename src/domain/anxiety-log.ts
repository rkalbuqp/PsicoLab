import { z } from 'zod';
import { DurationSchema, IntensitySchema } from './duration';
import { IsoDateTimeSchema, LogIdSchema, PatientIdSchema } from './ids';

/* Opções fechadas viram chips tocáveis: menos digitação em momentos difíceis. */

export const PHYSICAL_SYMPTOMS = [
  'coracao_acelerado', 'falta_de_ar', 'aperto_no_peito', 'tremor', 'suor', 'tontura',
  'nausea', 'formigamento', 'calor_ou_frio', 'tensao_muscular', 'boca_seca',
] as const;
export const COGNITIVE_SYMPTOMS = [
  'pensamentos_acelerados', 'medo_de_perder_controle', 'medo_de_morrer', 'dificuldade_de_concentrar',
  'mente_em_branco', 'sensacao_de_irrealidade', 'preocupacao_repetitiva',
] as const;
export const EMOTIONAL_SYMPTOMS = [
  'medo', 'angustia', 'irritacao', 'tristeza', 'vergonha', 'desamparo', 'inquietacao',
] as const;
export const COPING_STRATEGIES = [
  'respiracao_lenta', 'aterramento_5_sentidos', 'agua_gelada', 'sair_do_local', 'movimento',
  'musica', 'conversar_com_alguem', 'mensagem_para_psicologa', 'medicacao_prescrita', 'esperar_passar',
] as const;
export const SUPPORT_SOURCES = ['sozinho', 'familia', 'amigos', 'parceiro', 'colegas', 'servico_de_saude'] as const;

export type PhysicalSymptom = (typeof PHYSICAL_SYMPTOMS)[number];
export type CognitiveSymptom = (typeof COGNITIVE_SYMPTOMS)[number];
export type EmotionalSymptom = (typeof EMOTIONAL_SYMPTOMS)[number];
export type CopingStrategy = (typeof COPING_STRATEGIES)[number];
export type SupportSource = (typeof SUPPORT_SOURCES)[number];

export const STRATEGY_EFFECT = ['ajudou', 'ajudou_um_pouco', 'nao_ajudou', 'nao_sei'] as const;

const FreeText = z.string().trim().max(2000);

/** Dados que o paciente preenche (entrada do formulário). */
export const AnxietyLogDraftSchema = z.object({
  episodeKind: z.enum(['ansiedade', 'panico']),
  startedAt: IsoDateTimeSchema,
  symptoms: z
    .object({
      physical: z.array(z.enum(PHYSICAL_SYMPTOMS)),
      cognitive: z.array(z.enum(COGNITIVE_SYMPTOMS)),
      emotional: z.array(z.enum(EMOTIONAL_SYMPTOMS)),
      other: FreeText.optional(),
    })
    .refine(
      (s) => s.physical.length + s.cognitive.length + s.emotional.length > 0 || (s.other ?? '').length > 0,
      { error: 'Marque pelo menos um sintoma, ou descreva com suas palavras.', path: ['physical'] },
    ),
  coping: z.object({
    strategies: z.array(z.enum(COPING_STRATEGIES)),
    effect: z.enum(STRATEGY_EFFECT),
    support: z.array(z.enum(SUPPORT_SOURCES)),
    other: FreeText.optional(),
  }),
  duration: DurationSchema,
  peakIntensity: IntensitySchema,
  /** "O que senti durante a crise", com as palavras do paciente. */
  feltDuring: FreeText.optional(),
  shareWithPsychologist: z.boolean(),
});

/** Registro persistido (o que vem do banco e entra na linha do tempo). */
export const AnxietyLogSchema = AnxietyLogDraftSchema.extend({
  id: LogIdSchema,
  patientId: PatientIdSchema,
  createdAt: IsoDateTimeSchema,
});

export type AnxietyLogDraftInput = z.input<typeof AnxietyLogDraftSchema>;
export type AnxietyLogDraft = z.output<typeof AnxietyLogDraftSchema>;
export type AnxietyLog = z.output<typeof AnxietyLogSchema>;
