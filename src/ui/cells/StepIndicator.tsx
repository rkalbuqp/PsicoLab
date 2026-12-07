import { cn } from '@/lib/cn';

interface StepIndicatorProps {
  readonly steps: readonly string[];
  readonly current: number;
}

/** Célula: mostra onde a pessoa está, sem pressa e sem contagem regressiva. */
export function StepIndicator({ steps, current }: StepIndicatorProps) {
  return (
    <ol className="flex gap-2" aria-label="Etapas">
      {steps.map((s, i) => (
        <li key={s} className="flex-1" aria-current={i === current ? 'step' : undefined}>
          <span className={cn('block h-1.5 rounded-full', i <= current ? 'bg-lavanda-500' : 'bg-line')} />
          <span className={cn('mt-1 hidden text-sm md:block', i === current ? 'text-ink' : 'text-ink-muted')}>{s}</span>
        </li>
      ))}
    </ol>
  );
}
