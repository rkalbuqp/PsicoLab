import { Check } from 'lucide-react';
import { cn } from '@/lib/cn';

interface ToggleChipProps {
  readonly label: string;
  readonly pressed: boolean;
  readonly onToggle: () => void;
  /** `checkbox` para múltipla escolha, `radio` para escolha única. */
  readonly role: 'checkbox' | 'radio';
}

/** Átomo: opção tocável grande. Marcação por ícone + cor (não só cor). */
export function ToggleChip({ label, pressed, onToggle, role }: ToggleChipProps) {
  return (
    <button
      type="button"
      role={role}
      aria-checked={pressed}
      onClick={onToggle}
      className={cn(
        'inline-flex min-h-12 items-center gap-2 rounded-full border px-4 text-base transition-colors',
        pressed ? 'border-lavanda-500 bg-lavanda-200 text-lavanda-800' : 'border-line bg-surface text-ink hover:bg-surface-sunken',
      )}
    >
      {pressed && <Check aria-hidden size={18} strokeWidth={2.25} />}
      {label}
    </button>
  );
}
