import { z } from 'zod';

/**
 * Duração com três formas de resposta, para não exigir precisão
 * de quem está saindo de uma crise.
 */
export const DURATION_RANGES = ['menos_5min', '5_15min', '15_30min', '30_60min', '1_3h', 'mais_3h'] as const;
export type DurationRange = (typeof DURATION_RANGES)[number];

export const DURATION_RANGE_LABEL: Record<DurationRange, string> = {
  menos_5min: 'Menos de 5 min',
  '5_15min': '5 a 15 min',
  '15_30min': '15 a 30 min',
  '30_60min': '30 min a 1 h',
  '1_3h': '1 a 3 h',
  mais_3h: 'Mais de 3 h',
};

export const DurationSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('faixa'), range: z.enum(DURATION_RANGES) }),
  z.object({ kind: z.literal('exata'), minutes: z.number().int().min(1).max(60 * 48) }),
  z.object({ kind: z.literal('nao_sei') }),
]);
export type Duration = z.infer<typeof DurationSchema>;

/** Escala 0–10 usada em intensidade. */
export const IntensitySchema = z.number().int().min(0).max(10);
export type Intensity = z.infer<typeof IntensitySchema>;
