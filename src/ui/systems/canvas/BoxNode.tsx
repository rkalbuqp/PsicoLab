import { Handle, NodeResizer, NodeToolbar, Position, type NodeProps } from '@xyflow/react';
import { GripHorizontal } from 'lucide-react';
import { memo } from 'react';
import { BOX_KIND_META, PASTEL_TONES } from '@/domain/schema-board';
import { cn } from '@/lib/cn';
import type { BoxFlowNode } from '@/state/board-flow';
import { useBoardStore } from '@/state/board.store';
import { TONE_CLASS, TONE_LABEL } from './tones';

const HANDLES = [
  { id: 'top', position: Position.Top, label: 'de cima' },
  { id: 'right', position: Position.Right, label: 'da direita' },
  { id: 'bottom', position: Position.Bottom, label: 'de baixo' },
  { id: 'left', position: Position.Left, label: 'da esquerda' },
] as const;

/**
 * Caixa do quadro. Arrasta-se pela faixa superior (bom para toque);
 * título e texto são editáveis direto, sem modal. Alças nos quatro
 * lados: arraste de uma alça até outra caixa para criar uma seta.
 */
function BoxNodeView({ id, data, selected }: NodeProps<BoxFlowNode>) {
  const updateBox = useBoardStore((s) => s.updateBox);
  const tone = TONE_CLASS[data.tone];

  return (
    <div className={cn('flex h-full w-full flex-col rounded-2xl border-2 shadow-sm', tone.box, selected && 'ring-4 ring-ceu-200')}>
      <NodeResizer isVisible={selected} minWidth={140} minHeight={80} lineClassName="!border-ceu-500" handleClassName="!h-3 !w-3 !bg-surface !border-ceu-500" />
      <NodeToolbar isVisible={selected} position={Position.Top} className="flex gap-1 rounded-full border border-line bg-surface p-1 shadow-sm">
        {PASTEL_TONES.map((t) => (
          <button key={t} type="button" aria-label={`Cor ${TONE_LABEL[t]}`} aria-pressed={data.tone === t}
            onClick={() => { updateBox(id, { tone: t }); }}
            className={cn('h-8 w-8 rounded-full border', TONE_CLASS[t].swatch, data.tone === t ? 'border-ink' : 'border-line')} />
        ))}
      </NodeToolbar>

      <div className={cn('box-drag flex cursor-grab items-center gap-2 px-3 pt-2 text-xs font-semibold uppercase tracking-wide active:cursor-grabbing', tone.header)}>
        <GripHorizontal aria-hidden size={16} />
        {BOX_KIND_META[data.kind].label}
      </div>
      <input
        aria-label="Título da caixa"
        placeholder="Título"
        value={data.title}
        onChange={(e) => { updateBox(id, { title: e.currentTarget.value }); }}
        className="nodrag mx-3 mt-1 bg-transparent text-base font-semibold text-ink placeholder:text-ink-muted/60 focus:outline-none"
      />
      <textarea
        aria-label="Texto da caixa"
        placeholder="Escreva aqui…"
        value={data.text}
        onChange={(e) => { updateBox(id, { text: e.currentTarget.value }); }}
        className="nodrag nowheel mx-3 mb-3 flex-1 resize-none bg-transparent text-sm leading-relaxed text-ink placeholder:text-ink-muted/60 focus:outline-none"
      />

      {HANDLES.map((h) => (
        <Handle key={h.id} id={h.id} type="source" position={h.position} aria-label={`Conectar pelo lado ${h.label}`} />
      ))}
    </div>
  );
}

export const BoxNode = memo(BoxNodeView);
