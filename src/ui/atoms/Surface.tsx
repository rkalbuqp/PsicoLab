import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export function Surface({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('rounded-2xl border border-line bg-surface p-5 md:p-6', className)} {...rest} />;
}
