import { BOX_KIND_META, type BoardEdge, type BoardNode, type BoxKind } from './schema-board';

/** Layouts iniciais neutros: só disposição espacial, sem conteúdo teórico. */
export const BOARD_TEMPLATE_IDS = ['em_branco', 'sequencia', 'centro_ramos', 'grade', 'duas_colunas'] as const;
export type BoardTemplateId = (typeof BOARD_TEMPLATE_IDS)[number];

export interface BoardTemplate {
  readonly id: BoardTemplateId;
  readonly name: string;
  readonly description: string;
  readonly build: (makeId: () => string) => { nodes: BoardNode[]; edges: BoardEdge[] };
}

const W = 220;
const H = 120;

function box(id: string, kind: BoxKind, x: number, y: number, title = ''): BoardNode {
  return { id, kind, tone: BOX_KIND_META[kind].tone, title, text: '', position: { x, y }, size: { width: W, height: H } };
}

function arrow(id: string, source: string, target: string, sourceHandle: string, targetHandle: string): BoardEdge {
  return { id, source, target, sourceHandle, targetHandle, label: '', direction: 'ida', dashed: false };
}

export const BOARD_TEMPLATES: readonly BoardTemplate[] = [
  {
    id: 'em_branco',
    name: 'Em branco',
    description: 'Comece do zero.',
    build: () => ({ nodes: [], edges: [] }),
  },
  {
    id: 'sequencia',
    name: 'Sequência',
    description: 'Quatro caixas ligadas da esquerda para a direita.',
    build: (makeId) => {
      const kinds: readonly BoxKind[] = ['disparador', 'modo', 'resposta', 'livre'];
      const nodes = kinds.map((k, i) => box(makeId(), k, i * (W + 80), 0));
      const edges = nodes.slice(1).map((n, i) => {
        const prev = nodes.at(i);
        return prev === undefined ? null : arrow(makeId(), prev.id, n.id, 'right', 'left');
      });
      return { nodes, edges: edges.filter((e): e is BoardEdge => e !== null) };
    },
  },
  {
    id: 'centro_ramos',
    name: 'Centro e ramos',
    description: 'Uma caixa central com quatro ao redor.',
    build: (makeId) => {
      const center = box(makeId(), 'modo', 0, 0);
      const around = [
        { node: box(makeId(), 'livre', 0, -(H + 100)), from: 'top', to: 'bottom' },
        { node: box(makeId(), 'livre', W + 120, 0), from: 'right', to: 'left' },
        { node: box(makeId(), 'livre', 0, H + 100), from: 'bottom', to: 'top' },
        { node: box(makeId(), 'livre', -(W + 120), 0), from: 'left', to: 'right' },
      ] as const;
      return {
        nodes: [center, ...around.map((a) => a.node)],
        edges: around.map((a) => arrow(makeId(), center.id, a.node.id, a.from, a.to)),
      };
    },
  },
  {
    id: 'grade',
    name: 'Grade 2 × 3',
    description: 'Seis caixas soltas para organizar livremente.',
    build: (makeId) => ({
      nodes: Array.from({ length: 6 }, (_, i) => box(makeId(), 'livre', (i % 3) * (W + 48), Math.floor(i / 3) * (H + 48))),
      edges: [],
    }),
  },
  {
    id: 'duas_colunas',
    name: 'Duas colunas',
    description: 'Três pares lado a lado, ligados por setas.',
    build: (makeId) => {
      const left = [0, 1, 2].map((i) => box(makeId(), 'disparador', 0, i * (H + 40)));
      const right = [0, 1, 2].map((i) => box(makeId(), 'resposta', W + 160, i * (H + 40)));
      const edges = left.flatMap((l, i) => {
        const r = right.at(i);
        return r === undefined ? [] : [arrow(makeId(), l.id, r.id, 'right', 'left')];
      });
      return { nodes: [...left, ...right], edges };
    },
  },
];
