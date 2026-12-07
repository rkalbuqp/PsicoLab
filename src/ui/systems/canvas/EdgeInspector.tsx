import { Panel } from '@xyflow/react';
import { useShallow } from 'zustand/react/shallow';
import type { ArrowDirection } from '@/domain/schema-board';
import { useBoardStore } from '@/state/board.store';
import { TextInput, ToggleChip } from '../../atoms';
import { ChoiceGroup } from '../../cells';

const DIRECTION_OPTIONS: ReadonlyArray<{ value: ArrowDirection; label: string }> = [
  { value: 'ida', label: 'Seta →' },
  { value: 'ida_e_volta', label: 'Dupla ↔' },
  { value: 'sem_seta', label: 'Linha —' },
];

/** Aparece quando uma única seta está selecionada: direção, traço e rótulo. */
export function EdgeInspector() {
  const { edge, setEdgeDirection, toggleEdgeDashed, setEdgeLabel } = useBoardStore(useShallow((s) => {
    const selected = s.edges.filter((e) => e.selected === true);
    return {
      edge: selected.length === 1 ? selected[0] : undefined,
      setEdgeDirection: s.setEdgeDirection,
      toggleEdgeDashed: s.toggleEdgeDashed,
      setEdgeLabel: s.setEdgeLabel,
    };
  }));
  if (edge === undefined) return null;

  return (
    <Panel position="bottom-center" className="flex max-w-xl flex-col gap-3 rounded-2xl border border-line bg-surface p-4 shadow-md">
      <ChoiceGroup legend="Conexão" value={edge.data?.direction ?? 'ida'} options={DIRECTION_OPTIONS}
        onChange={(d) => { setEdgeDirection(edge.id, d); }} />
      <div className="flex flex-wrap items-center gap-2">
        <ToggleChip role="checkbox" label="Tracejada" pressed={edge.data?.dashed ?? false} onToggle={() => { toggleEdgeDashed(edge.id); }} />
        <TextInput aria-label="Rótulo da seta" placeholder="Rótulo (opcional)" className="flex-1"
          value={typeof edge.label === 'string' ? edge.label : ''}
          onChange={(e) => { setEdgeLabel(edge.id, e.currentTarget.value); }} />
      </div>
    </Panel>
  );
}
