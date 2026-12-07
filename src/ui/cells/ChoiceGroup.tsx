import { ToggleChip } from '../atoms';
import type { ChipOption } from './ChipGroup';

interface ChoiceGroupProps<T extends string> {
  readonly legend: string;
  readonly options: ReadonlyArray<ChipOption<T>>;
  readonly value: T | undefined;
  readonly onChange: (next: T) => void;
}

/** Célula: escolha única em chips (semântica de radiogroup). */
export function ChoiceGroup<T extends string>({ legend, options, value, onChange }: ChoiceGroupProps<T>) {
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-1 text-base font-semibold text-ink">{legend}</legend>
      <div role="radiogroup" className="flex flex-wrap gap-2">
        {options.map((o) => (
          <ToggleChip key={o.value} role="radio" label={o.label} pressed={value === o.value} onToggle={() => { onChange(o.value); }} />
        ))}
      </div>
    </fieldset>
  );
}
