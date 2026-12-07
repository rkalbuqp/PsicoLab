import { z } from 'zod';
import { BoardIdSchema, IsoDateTimeSchema, PatientIdSchema, PsychologistIdSchema } from './ids';

/**
 * Quadro visual livre do psicólogo. O vocabulário é neutro de propósito:
 * nenhuma categoria aqui nomeia abordagem teórica. As categorias só
 * mudam a cor e o rótulo padrão; o profissional renomeia como quiser.
 */
export const BOX_KINDS = ['livre', 'disparador', 'modo', 'resposta', 'nota'] as const;
export type BoxKind = (typeof BOX_KINDS)[number];

export const PASTEL_TONES = ['lavanda', 'salvia', 'pessego', 'ceu', 'rosa', 'manteiga', 'neutro'] as const;
export type PastelTone = (typeof PASTEL_TONES)[number];

export const BOX_KIND_META: Record<BoxKind, { readonly label: string; readonly tone: PastelTone }> = {
  livre: { label: 'Caixa de texto', tone: 'neutro' },
  disparador: { label: 'Disparador', tone: 'pessego' },
  modo: { label: 'Modo', tone: 'lavanda' },
  resposta: { label: 'Resposta', tone: 'salvia' },
  nota: { label: 'Nota', tone: 'manteiga' },
};

const PointSchema = z.object({ x: z.number(), y: z.number() });
const SizeSchema = z.object({ width: z.number().min(80).max(1200), height: z.number().min(48).max(1200) });

export const BoardNodeSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(BOX_KINDS),
  tone: z.enum(PASTEL_TONES),
  /** Título curto opcional (ex.: "Quando alguém se atrasa"). */
  title: z.string().max(120),
  text: z.string().max(4000),
  position: PointSchema,
  size: SizeSchema,
});

export const ARROW_DIRECTIONS = ['ida', 'ida_e_volta', 'sem_seta'] as const;
export type ArrowDirection = (typeof ARROW_DIRECTIONS)[number];

export const BoardEdgeSchema = z.object({
  id: z.string().min(1),
  source: z.string().min(1),
  target: z.string().min(1),
  sourceHandle: z.string().nullable(),
  targetHandle: z.string().nullable(),
  label: z.string().max(120),
  direction: z.enum(ARROW_DIRECTIONS),
  dashed: z.boolean(),
});

export const BoardSnapshotSchema = z
  .object({
    nodes: z.array(BoardNodeSchema),
    edges: z.array(BoardEdgeSchema),
    viewport: z.object({ x: z.number(), y: z.number(), zoom: z.number().positive() }),
  })
  .refine(
    (b) => {
      const ids = new Set(b.nodes.map((n) => n.id));
      return b.edges.every((e) => ids.has(e.source) && ids.has(e.target));
    },
    { error: 'Há setas apontando para caixas que não existem.' },
  );

export const SchemaBoardSchema = z.object({
  id: BoardIdSchema,
  ownerId: PsychologistIdSchema,
  /** Opcional: o quadro pode ser genérico ou de um paciente. */
  patientId: PatientIdSchema.optional(),
  title: z.string().trim().min(1).max(160),
  snapshot: BoardSnapshotSchema,
  updatedAt: IsoDateTimeSchema,
});

export type BoardNode = z.infer<typeof BoardNodeSchema>;
export type BoardEdge = z.infer<typeof BoardEdgeSchema>;
export type BoardSnapshot = z.infer<typeof BoardSnapshotSchema>;
export type SchemaBoard = z.infer<typeof SchemaBoardSchema>;
