import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';

type Variant = 'primary' | 'secondary' | 'ghost';
type Size = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly variant?: Variant;
  readonly size?: Size;
  readonly icon?: ReactNode;
}

const VARIANT: Record<Variant, string> = {
  primary: 'bg-primary text-on-primary border-primary-strong/40 hover:bg-lavanda-200/80',
  secondary: 'bg-surface text-ink border-line hover:bg-surface-sunken',
  ghost: 'bg-transparent text-ink-muted border-transparent hover:bg-surface-sunken',
};
const SIZE: Record<Size, string> = {
  sm: 'min-h-10 px-3 text-sm pointer-coarse:min-h-11', // barras de ferramentas; maior no toque
  md: 'min-h-11 px-4 text-base',   // 44px: mínimo confortável ao toque
  lg: 'min-h-14 px-6 text-lg',     // 56px: ações principais em fluxos de crise
};

/** Átomo: botão com alvo tocável ≥ 44px e foco sempre visível. */
export function Button({ variant = 'secondary', size = 'md', icon, className, children, type = 'button', ...rest }: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-soft border font-medium transition-colors',
        'disabled:cursor-not-allowed disabled:opacity-50',
        VARIANT[variant], SIZE[size], className,
      )}
      {...rest}
    >
      {icon}
      {children}
    </button>
  );
}
