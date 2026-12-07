import type { InputHTMLAttributes, Ref } from 'react';
import { cn } from '@/lib/cn';

export interface TextInputProps extends InputHTMLAttributes<HTMLInputElement> {
  readonly invalid?: boolean;
  readonly ref?: Ref<HTMLInputElement>;
}

export function TextInput({ invalid = false, className, ...rest }: TextInputProps) {
  return (
    <input
      aria-invalid={invalid}
      className={cn(
        'min-h-12 w-full rounded-soft border bg-surface px-4 text-base text-ink placeholder:text-ink-muted/70',
        invalid ? 'border-rosa-500' : 'border-line',
        className,
      )}
      {...rest}
    />
  );
}
