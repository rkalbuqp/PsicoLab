import { useId } from 'react';
import { FieldMessage, ToggleChip } from '../atoms';

export interface ChipOption<T extends string> {
  readonly value: T;
  readonly label: string;
}

interface ChipGroupProps<T extends string> {
  readonly legend: string;
  readonly hint?: string;
  readonly options: ReadonlyArray<ChipOption<T>>;
  readonly value: readonly T[];
  readonly onChange: (next: T[]) => void;
  readonly error?: string | undefined;
}

/** Célula: múltipla escolha em chips. Genérica no tipo literal das opções. */
export function ChipGroup<T extends string>({ legend, hint, options, value, onChange, error }: ChipGroupProps<T>) {
  const id = useId();
  const selected = new Set<T>(value);
  const toggle = (option: T) => {
    onChange(selected.has(option) ? value.filter((v) => v !== option) : [...value, option]);
  };
  return (
    <fieldset className="flex flex-col gap-3" aria-describedby={error === undefined ? undefined : `${id}-err`}>
      <legend className="mb-1 text-base font-semibold text-ink">{legend}</legend>
      {hint !== undefined && <p className="text-sm text-ink-muted">{hint}</p>}
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <ToggleChip key={o.value} role="checkbox" label={o.label} pressed={selected.has(o.value)} onToggle={() => { toggle(o.value); }} />
        ))}
      </div>
      {error !== undefined && <FieldMessage id={`${id}-err`} tone="error">{error}</FieldMessage>}
    </fieldset>
  );
}
