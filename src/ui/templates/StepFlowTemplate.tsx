import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button, Heading } from '../atoms';
import { StepIndicator } from '../cells';

interface StepFlowTemplateProps {
  readonly title: string;
  readonly reassurance: string;
  readonly steps: readonly string[];
  readonly current: number;
  readonly onBack: () => void;
  readonly onNext: () => void;
  readonly submitting: boolean;
  readonly children: ReactNode;
}

/**
 * Template: um passo por vez, botões grandes e fixos embaixo no celular.
 * Pensado para baixa carga cognitiva durante ou logo após uma crise.
 */
export function StepFlowTemplate({ title, reassurance, steps, current, onBack, onNext, submitting, children }: StepFlowTemplateProps) {
  const isLast = current === steps.length - 1;
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 pb-28 md:pb-0">
      <header className="flex flex-col gap-3">
        <Heading level={1}>{title}</Heading>
        <p className="text-ink-muted">{reassurance}</p>
        <StepIndicator steps={steps} current={current} />
      </header>

      <section aria-live="polite" className="flex flex-col gap-8">
        <Heading level={2} className="sr-only">{steps[current] ?? ''}</Heading>
        {children}
      </section>

      <nav className="fixed inset-x-0 bottom-[calc(3.5rem+1px)] z-10 flex gap-3 border-t border-line bg-canvas/95 p-4 backdrop-blur md:static md:border-0 md:bg-transparent md:p-0">
        <Button size="lg" variant="ghost" onClick={onBack} disabled={current === 0} icon={<ArrowLeft aria-hidden size={20} />}>
          Voltar
        </Button>
        <Button
          size="lg"
          variant="primary"
          className="flex-1"
          onClick={onNext}
          disabled={submitting}
          icon={isLast ? <Check aria-hidden size={20} /> : <ArrowRight aria-hidden size={20} />}
        >
          {isLast ? 'Salvar registro' : 'Continuar'}
        </Button>
      </nav>
    </div>
  );
}
