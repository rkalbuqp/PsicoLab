import { useId } from 'react';

interface IntensityScaleProps {
  readonly label: string;
  readonly value: number;
  readonly onChange: (next: number) => void;
  readonly lowLabel?: string;
  readonly highLabel?: string;
}

/** Célula: escala 0–10 com slider nativo (teclado, leitor de tela e toque). */
export function IntensityScale({ label, value, onChange, lowLabel = 'Fraca', highLabel = 'A mais forte' }: IntensityScaleProps) {
  const id = useId();
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-base font-semibold text-ink">
        {label}: <span className="tabular-nums">{value}</span>
      </label>
      <input
        id={id}
        type="range"
        min={0}
        max={10}
        step={1}
        value={value}
        aria-valuetext={`${value} de 10`}
        onChange={(e) => { onChange(e.currentTarget.valueAsNumber); }}
        className="h-12 w-full accent-lavanda-500"
      />
      <div className="flex justify-between text-sm text-ink-muted" aria-hidden>
        <span>{lowLabel}</span>
        <span>{highLabel}</span>
      </div>
    </div>
  );
}
