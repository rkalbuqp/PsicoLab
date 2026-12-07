import { MarkerType, type Edge, type EdgeMarker, type Node } from '@xyflow/react';
import type { ArrowDirection, BoardEdge, BoardNode, BoxKind, PastelTone } from '@/domain/schema-board';

/**
 * Tipos do canvas (React Flow) derivados do domínio. `data` usa `type`
 * (não `interface`) para ser compatível com `Record<string, unknown>`.
 */
export type BoxNodeData = {
  kind: BoxKind;
  tone: PastelTone;
  title: string;
  text: string;
};
export type BoxFlowNode = Node<BoxNodeData, 'box'>;

export type ArrowEdgeData = {
  direction: ArrowDirection;
  dashed: boolean;
};
export type ArrowFlowEdge = Edge<ArrowEdgeData>;

const ARROW_COLOR = 'var(--color-ink-muted)';
const arrowMarker: EdgeMarker = { type: MarkerType.ArrowClosed, width: 18, height: 18, color: ARROW_COLOR };

export function markersFor(direction: ArrowDirection): Pick<ArrowFlowEdge, 'markerEnd' | 'markerStart'> {
  switch (direction) {
    case 'ida':
      return { markerEnd: arrowMarker };
    case 'ida_e_volta':
      return { markerEnd: arrowMarker, markerStart: arrowMarker };
    case 'sem_seta':
      return {};
  }
}

export function toFlowNode(n: BoardNode): BoxFlowNode {
  return {
    id: n.id,
    type: 'box',
    position: n.position,
    width: n.size.width,
    height: n.size.height,
    dragHandle: '.box-drag',
    data: { kind: n.kind, tone: n.tone, title: n.title, text: n.text },
  };
}

export function toFlowEdge(e: BoardEdge): ArrowFlowEdge {
  return {
    id: e.id,
    source: e.source,
    target: e.target,
    sourceHandle: e.sourceHandle,
    targetHandle: e.targetHandle,
    type: 'smoothstep',
    label: e.label.length > 0 ? e.label : undefined,
    style: { stroke: ARROW_COLOR, strokeWidth: 1.75, strokeDasharray: e.dashed ? '6 6' : undefined },
    data: { direction: e.direction, dashed: e.dashed },
    ...markersFor(e.direction),
  };
}

export function fromFlowNode(n: BoxFlowNode): BoardNode {
  return {
    id: n.id,
    kind: n.data.kind,
    tone: n.data.tone,
    title: n.data.title,
    text: n.data.text,
    position: n.position,
    size: { width: n.width ?? n.measured?.width ?? 220, height: n.height ?? n.measured?.height ?? 120 },
  };
}

export function fromFlowEdge(e: ArrowFlowEdge): BoardEdge {
  return {
    id: e.id,
    source: e.source,
    target: e.target,
    sourceHandle: e.sourceHandle ?? null,
    targetHandle: e.targetHandle ?? null,
    label: typeof e.label === 'string' ? e.label : '',
    direction: e.data?.direction ?? 'ida',
    dashed: e.data?.dashed ?? false,
  };
}
