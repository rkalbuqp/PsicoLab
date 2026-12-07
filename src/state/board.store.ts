import { addEdge, type Connection, type OnEdgesChange, type OnNodesChange, type Viewport, type XYPosition } from '@xyflow/react';
import { create } from 'zustand';
import { BOARD_TEMPLATES, type BoardTemplateId } from '@/domain/board-templates';
import { BOX_KIND_META, type ArrowDirection, type BoardSnapshot, type BoxKind } from '@/domain/schema-board';
import { newId } from '@/lib/id';
import {
  fromFlowEdge, fromFlowNode, toFlowEdge, toFlowNode,
  type ArrowFlowEdge, type BoxFlowNode, type BoxNodeData,
} from './board-flow';

interface BoardState {
  nodes: BoxFlowNode[];
  edges: ArrowFlowEdge[];
  onNodesChange: OnNodesChange<BoxFlowNode>;
  onEdgesChange: OnEdgesChange<ArrowFlowEdge>;
  connect: (connection: Connection) => void;
  addBox: (kind: BoxKind, position: XYPosition) => string;
  updateBox: (id: string, patch: Partial<Pick<BoxNodeData, 'title' | 'text' | 'tone'>>) => void;
  setEdgeDirection: (id: string, direction: ArrowDirection) => void;
  toggleEdgeDashed: (id: string) => void;
  setEdgeLabel: (id: string, label: string) => void;
  removeSelected: () => void;
  applyTemplate: (id: BoardTemplateId, origin: XYPosition) => void;
  load: (snapshot: BoardSnapshot) => void;
  snapshot: (viewport: Viewport) => BoardSnapshot;
}

export const useBoardStore = create<BoardState>()((set, get) => ({
  nodes: [],
  edges: [],

  onNodesChange: (changes) => { set({ nodes: changes.applyTo(get().nodes) }); },
  onEdgesChange: (changes) => { set({ edges: changes.applyTo(get().edges) }); },

  connect: (connection) => {
    if (connection.source === connection.target) return;
    const edge = toFlowEdge({
      id: newId(),
      source: connection.source,
      target: connection.target,
      sourceHandle: connection.sourceHandle,
      targetHandle: connection.targetHandle,
      label: '',
      direction: 'ida',
      dashed: false,
    });
    set({ edges: addEdge(edge, get().edges) });
  },

  addBox: (kind, position) => {
    const id = newId();
    const node = toFlowNode({
      id, kind, tone: BOX_KIND_META[kind].tone, title: '', text: '',
      position, size: { width: 220, height: 120 },
    });
    set({ nodes: [...get().nodes.map((n) => ({ ...n, selected: false })), { ...node, selected: true }] });
    return id;
  },

  updateBox: (id, patch) => {
    set({ nodes: get().nodes.map((n) => (n.id === id ? { ...n, data: { ...n.data, ...patch } } : n)) });
  },

  setEdgeDirection: (id, direction) => {
    set({
      edges: get().edges.map((e) => {
        if (e.id !== id) return e;
        return { ...toFlowEdge({ ...fromFlowEdge(e), direction }), selected: e.selected ?? false };
      }),
    });
  },

  toggleEdgeDashed: (id) => {
    set({
      edges: get().edges.map((e) => {
        if (e.id !== id) return e;
        const domain = fromFlowEdge(e);
        return { ...toFlowEdge({ ...domain, dashed: !domain.dashed }), selected: e.selected ?? false };
      }),
    });
  },

  setEdgeLabel: (id, label) => {
    set({ edges: get().edges.map((e) => (e.id === id ? { ...e, label: label.length > 0 ? label : undefined } : e)) });
  },

  removeSelected: () => {
    const removed = new Set(get().nodes.filter((n) => n.selected === true).map((n) => n.id));
    set({
      nodes: get().nodes.filter((n) => !removed.has(n.id)),
      edges: get().edges.filter((e) => e.selected !== true && !removed.has(e.source) && !removed.has(e.target)),
    });
  },

  applyTemplate: (id, origin) => {
    const template = BOARD_TEMPLATES.find((t) => t.id === id);
    if (template === undefined) return;
    const built = template.build(newId);
    set({
      nodes: [
        ...get().nodes,
        ...built.nodes.map((n) => toFlowNode({ ...n, position: { x: n.position.x + origin.x, y: n.position.y + origin.y } })),
      ],
      edges: [...get().edges, ...built.edges.map(toFlowEdge)],
    });
  },

  load: (snapshot) => {
    set({ nodes: snapshot.nodes.map(toFlowNode), edges: snapshot.edges.map(toFlowEdge) });
  },

  snapshot: (viewport) => ({
    nodes: get().nodes.map(fromFlowNode),
    edges: get().edges.map(fromFlowEdge),
    viewport,
  }),
}));
