import { cn } from '@/lib/cn';

interface FieldMessageProps {
  readonly id: string;
  readonly tone: 'hint' | 'error';
  readonly children: string;
}

/** Mensagem associada ao campo via aria-describedby; erros são anunciados. */
export function FieldMessage({ id, tone, children }: FieldMessageProps) {
  return (
    <p
      id={id}
      role={tone === 'error' ? 'alert' : undefined}
      className={cn('text-sm', tone === 'error' ? 'rounded-lg bg-danger-bg px-3 py-1.5 text-danger-ink' : 'text-ink-muted')}
    >
      {children}
    </p>
  );
}
