import { DURATION_RANGES, DURATION_RANGE_LABEL, type Duration, type DurationRange } from '@/domain/duration';
import { ToggleChip } from '../atoms';

interface DurationPickerProps {
  readonly legend: string;
  readonly value: Duration;
  readonly onChange: (next: Duration) => void;
}

/** Célula: duração por faixa (padrão), com "não sei" como resposta válida. */
export function DurationPicker({ legend, value, onChange }: DurationPickerProps) {
  const isRange = (r: DurationRange) => value.kind === 'faixa' && value.range === r;
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-1 text-base font-semibold text-ink">{legend}</legend>
      <div role="radiogroup" className="flex flex-wrap gap-2">
        {DURATION_RANGES.map((r) => (
          <ToggleChip key={r} role="radio" label={DURATION_RANGE_LABEL[r]} pressed={isRange(r)} onToggle={() => { onChange({ kind: 'faixa', range: r }); }} />
        ))}
        <ToggleChip role="radio" label="Não sei" pressed={value.kind === 'nao_sei'} onToggle={() => { onChange({ kind: 'nao_sei' }); }} />
      </div>
    </fieldset>
  );
}
