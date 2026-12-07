import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface NavItem<K extends string> {
  readonly key: K;
  readonly label: string;
  readonly icon: LucideIcon;
}

interface AppShellProps<K extends string> {
  readonly items: ReadonlyArray<NavItem<K>>;
  readonly active: K;
  readonly onNavigate: (key: K) => void;
  readonly children: ReactNode;
  /** Páginas de canvas ocupam a tela inteira no desktop. */
  readonly fullBleed?: boolean;
  /** Conteúdo extra no topo da navegação (ex.: troca de papel na demonstração). */
  readonly navHeader?: ReactNode;
}

/**
 * Template responsivo: barra inferior no celular/tablet (alcance do polegar),
 * barra lateral no desktop.
 */
export function AppShell<K extends string>({ items, active, onNavigate, children, fullBleed = false, navHeader }: AppShellProps<K>) {
  return (
    <div className="flex min-h-dvh flex-col md:flex-row">
      <nav aria-label="Principal" className="order-last fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface md:static md:order-first md:w-60 md:border-r md:border-t-0">
        <p className="hidden px-6 pb-2 pt-6 text-lg font-semibold text-lavanda-800 md:block">PsicoLab</p>
        {navHeader !== undefined && <div className="hidden px-4 pb-4 md:block">{navHeader}</div>}
        <ul className="flex justify-around md:flex-col md:gap-1 md:px-3">
          {items.map(({ key, label, icon: Icon }) => (
            <li key={key} className="min-w-0 flex-1 md:flex-none">
              <button type="button" aria-current={key === active ? 'page' : undefined} onClick={() => { onNavigate(key); }}
                className={cn(
                  'flex min-h-14 w-full flex-col items-center justify-center gap-0.5 rounded-xl px-0 text-[0.7rem] tracking-tight md:flex-row md:px-3 md:justify-start md:gap-3 md:text-base',
                  key === active ? 'bg-lavanda-100 font-semibold text-lavanda-800' : 'text-ink-muted hover:bg-surface-sunken',
                )}>
                <Icon aria-hidden size={22} />
                <span className="max-w-full truncate">{label}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>
      {navHeader !== undefined && <div className="border-b border-line bg-surface px-4 py-2 md:hidden">{navHeader}</div>}
      <main className={cn('flex-1 pb-24 md:pb-0', fullBleed ? 'p-3 md:h-dvh md:p-4' : 'p-4 md:p-10')}>{children}</main>
    </div>
  );
}
