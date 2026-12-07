import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface HeadingProps {
  readonly level: 1 | 2 | 3;
  readonly children: ReactNode;
  readonly className?: string;
  readonly id?: string;
}

const STYLE: Record<HeadingProps['level'], string> = {
  1: 'text-2xl md:text-3xl font-semibold tracking-tight',
  2: 'text-xl md:text-2xl font-semibold',
  3: 'text-lg font-semibold',
};

export function Heading({ level, children, className, id }: HeadingProps) {
  const Tag = level === 1 ? 'h1' : level === 2 ? 'h2' : 'h3';
  return <Tag id={id} className={cn('text-ink', STYLE[level], className)}>{children}</Tag>;
}
