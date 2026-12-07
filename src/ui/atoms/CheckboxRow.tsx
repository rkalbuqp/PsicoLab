import { Check } from 'lucide-react';
import { cn } from '@/lib/cn';

interface CheckboxRowProps {
  readonly label: string;
  readonly checked: boolean;
  readonly onToggle: () => void;
  readonly invalid?: boolean;
  readonly describedBy?: string | undefined;
}

/**
 * Átomo: caixa de marcação com rótulo longo, em linha inteira tocável.
 * Usada onde o texto não cabe num chip (cláusulas do termo).
 */
export function CheckboxRow({ label, checked, onToggle, invalid = false, describedBy }: CheckboxRowProps) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-invalid={invalid}
      aria-describedby={describedBy}
      onClick={onToggle}
      className={cn(
        'flex min-h-12 w-full items-start gap-3 rounded-xl border px-4 py-3 text-left text-base transition-colors',
        checked ? 'border-lavanda-500 bg-lavanda-100 text-lavanda-800' : 'border-line bg-surface text-ink hover:bg-surface-sunken',
        invalid && !checked && 'border-rosa-500',
      )}
    >
      <span
        aria-hidden
        className={cn(
          'mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md border-2',
          checked ? 'border-lavanda-500 bg-lavanda-200' : 'border-line bg-surface',
        )}
      >
        {checked && <Check size={16} strokeWidth={3} />}
      </span>
      <span>{label}</span>
    </button>
  );
}
