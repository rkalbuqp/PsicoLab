import type { Ref, TextareaHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  readonly invalid?: boolean;
  readonly ref?: Ref<HTMLTextAreaElement>;
}

export function TextArea({ invalid = false, className, rows = 4, ...rest }: TextAreaProps) {
  return (
    <textarea
      rows={rows}
      aria-invalid={invalid}
      className={cn(
        'w-full rounded-soft border bg-surface px-4 py-3 text-base text-ink placeholder:text-ink-muted/70',
        invalid ? 'border-rosa-500' : 'border-line',
        className,
      )}
      {...rest}
    />
  );
}
