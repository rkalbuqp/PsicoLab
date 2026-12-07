import {
  Background, BackgroundVariant, ConnectionMode, Controls, MiniMap, Panel, ReactFlow, ReactFlowProvider, useNodesInitialized, useReactFlow,
  type FitViewOptions, type NodeTypes,
} from '@xyflow/react';
import { LayoutTemplate, Plus, Save, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { BOARD_TEMPLATES } from '@/domain/board-templates';
import { BOX_KINDS, BOX_KIND_META, type BoxKind } from '@/domain/schema-board';
import { useRepositories } from '@/data/context';
import { useBoardStore } from '@/state/board.store';
import { Button } from '../../atoms';
import { BoxNode } from './BoxNode';
import { EdgeInspector } from './EdgeInspector';

const nodeTypes = { box: BoxNode } satisfies NodeTypes;

/** Margem do enquadramento: deixa livre a faixa da barra de ferramentas. */
const FIT_OPTIONS = { padding: { top: '96px', right: '48px', bottom: '48px', left: '48px' }, maxZoom: 1.2 } as const satisfies FitViewOptions;

interface SchemaCanvasProps {
  /** Chave do quadro (por paciente ou genérico). */
  readonly boardKey: string;
}

/** Sistema: quadro visual livre com caixas e setas (pan/zoom, toque e mouse). */
export function SchemaCanvas(props: SchemaCanvasProps) {
  return (
    <ReactFlowProvider>
      <CanvasInner {...props} />
    </ReactFlowProvider>
  );
}

const isTypingTarget = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));

function CanvasInner({ boardKey }: SchemaCanvasProps) {
  const { boards } = useRepositories();
  const { screenToFlowPosition, getViewport, setViewport, fitView } = useReactFlow();
  const wrapper = useRef<HTMLDivElement>(null);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [fitRequest, setFitRequest] = useState(0);
  const nodesInitialized = useNodesInitialized();

  // Enquadra o quadro depois que as caixas de um layout foram medidas.
  useEffect(() => {
    if (fitRequest > 0 && nodesInitialized) void fitView({ ...FIT_OPTIONS, duration: 300 });
  }, [fitRequest, nodesInitialized, fitView]);

  const { nodes, edges, onNodesChange, onEdgesChange, connect, addBox, applyTemplate, removeSelected, load, snapshot } =
    useBoardStore(useShallow((s) => ({
      nodes: s.nodes, edges: s.edges, onNodesChange: s.onNodesChange, onEdgesChange: s.onEdgesChange, connect: s.connect,
      addBox: s.addBox, applyTemplate: s.applyTemplate, removeSelected: s.removeSelected, load: s.load, snapshot: s.snapshot,
    })));

  /** Centro visível do canvas, em coordenadas do quadro. */
  const viewportCenter = useCallback(() => {
    const rect = wrapper.current?.getBoundingClientRect();
    if (rect === undefined) return { x: 0, y: 0 };
    return screenToFlowPosition({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
  }, [screenToFlowPosition]);

  const addAtCenter = useCallback((kind: BoxKind) => {
    const c = viewportCenter();
    addBox(kind, { x: c.x - 110, y: c.y - 60 });
  }, [addBox, viewportCenter]);

  // Carrega o quadro salvo (validado por schema na camada de dados).
  useEffect(() => {
    let active = true;
    void boards.load(boardKey).then((saved) => {
      if (!active || saved === null) return;
      load(saved);
      void setViewport(saved.viewport);
    });
    return () => { active = false; };
  }, [boards, boardKey, load, setViewport]);

  const save = useCallback(async () => {
    await boards.save(boardKey, snapshot(getViewport()));
    setSavedAt(new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }));
  }, [boards, boardKey, snapshot, getViewport]);

  // Salvamento automático com espera curta após a última mudança.
  useEffect(() => {
    const t = window.setTimeout(() => { void save(); }, 1000);
    return () => { window.clearTimeout(t); };
  }, [nodes, edges, save]);

  // Atalhos de desktop: N = nova caixa, Ctrl/Cmd+S = salvar.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); void save(); return; }
      if (isTypingTarget(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key.toLowerCase() === 'n') { e.preventDefault(); addAtCenter('livre'); }
    };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); };
  }, [addAtCenter, save]);

  // Duplo clique no fundo cria uma caixa de texto ali.
  const onDoubleClick = (e: MouseEvent<HTMLDivElement>) => {
    if (!(e.target instanceof Element) || !e.target.classList.contains('react-flow__pane')) return;
    const p = screenToFlowPosition({ x: e.clientX, y: e.clientY });
    addBox('livre', { x: p.x - 110, y: p.y - 60 });
  };

  return (
    <div ref={wrapper} className="relative h-full w-full overflow-hidden rounded-2xl border border-line bg-surface-sunken" onDoubleClick={onDoubleClick}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={connect}
        connectionMode={ConnectionMode.Loose}
        zoomOnDoubleClick={false}
        minZoom={0.2}
        maxZoom={2.5}
        snapToGrid
        snapGrid={[8, 8]}
        deleteKeyCode={['Delete', 'Backspace']}
        panOnScroll
        selectionOnDrag
        panOnDrag={[1, 2]}
        fitView
        fitViewOptions={FIT_OPTIONS}
        proOptions={{ hideAttribution: true }}
        aria-label="Quadro de esquemas"
      >
        <Background variant={BackgroundVariant.Dots} gap={24} size={1.5} color="var(--color-line)" />
        <Controls showInteractive={false} position="bottom-left" />
        <MiniMap pannable zoomable position="bottom-right" className="!hidden lg:!block" nodeColor="var(--color-lavanda-200)" bgColor="var(--color-surface)" maskColor="oklch(90% 0.01 80 / 0.6)" />

        <Panel position="top-left" className="z-10 flex max-w-[calc(100%-2rem)] flex-wrap gap-1.5 rounded-2xl border border-line bg-surface/95 p-2 shadow-sm">
          {BOX_KINDS.map((k) => (
            <Button key={k} size="sm" variant="secondary" onClick={() => { addAtCenter(k); }} icon={<Plus aria-hidden size={18} />}>
              {BOX_KIND_META[k].label}
            </Button>
          ))}
          <div className="relative">
            <Button size="sm" variant="secondary" aria-expanded={templatesOpen} onClick={() => { setTemplatesOpen(!templatesOpen); }} icon={<LayoutTemplate aria-hidden size={18} />}>
              Layouts
            </Button>
            {templatesOpen && (
              <ul className="absolute left-0 top-full z-10 mt-2 w-72 rounded-2xl border border-line bg-surface p-2 shadow-md">
                {BOARD_TEMPLATES.filter((t) => t.id !== 'em_branco').map((t) => (
                  <li key={t.id}>
                    <button type="button" className="w-full rounded-xl px-3 py-2 text-left hover:bg-surface-sunken"
                      onClick={() => {
                        applyTemplate(t.id, viewportCenter());
                        setTemplatesOpen(false);
                        setFitRequest((n) => n + 1);
                      }}>
                      <span className="block font-semibold text-ink">{t.name}</span>
                      <span className="block text-sm text-ink-muted">{t.description}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <Button size="sm" variant="ghost" onClick={removeSelected} icon={<Trash2 aria-hidden size={18} />}>Apagar</Button>
          <Button size="sm" variant="ghost" onClick={() => { void save(); }} icon={<Save aria-hidden size={18} />}>
            {savedAt === null ? 'Salvar' : `Salvo às ${savedAt}`}
          </Button>
        </Panel>

        <EdgeInspector />

      </ReactFlow>
      {nodes.length === 0 && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center p-6">
          <p className="max-w-sm rounded-2xl bg-surface/90 p-4 text-center text-ink-muted">
            Toque em um tipo de caixa ou escolha um layout. No computador, dê duplo clique no fundo ou aperte N.
            Para ligar caixas, arraste de uma bolinha da borda até outra caixa.
          </p>
        </div>
      )}
    </div>
  );
}
