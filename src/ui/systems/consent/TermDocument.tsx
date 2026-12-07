import { ChevronDown } from 'lucide-react';
import type { ConsentClause, ConsentTerm } from '@/domain/consent';
import { formatDate } from './format';
import { ClauseText } from './ClauseText';

const KIND_LABEL: Record<ConsentClause['acceptance'], string> = {
  destacado: 'autorização necessária',
  geral: '',
  opcional: 'opcional',
};

/** Cabeçalho do termo: título, versão, vigência e aviso de rascunho. */
export function TermHeader({ term }: { readonly term: ConsentTerm }) {
  return (
    <header className="flex flex-col gap-2">
      <h2 className="text-xl font-semibold text-ink">{term.title}</h2>
      <p className="text-sm text-ink-muted">Versão {term.version}, vigente desde {formatDate(term.effectiveFrom)}.</p>
      {term.reviewStatus === 'rascunho_revisao_juridica' && (
        <p className="rounded-lg bg-manteiga-100 px-3 py-2 text-sm text-manteiga-800">
          Texto-base em revisão jurídica. Pode mudar antes do uso com pacientes reais.
        </p>
      )}
    </header>
  );
}

/** Resumo em linguagem simples, antes do texto completo. */
export function TermSummary({ term }: { readonly term: ConsentTerm }) {
  return (
    <section aria-label="Resumo" className="rounded-xl bg-lavanda-100 px-4 py-4 text-lavanda-800">
      <h3 className="mb-2 font-semibold">Em poucas palavras</h3>
      <ul className="flex list-disc flex-col gap-1.5 pl-5">
        {term.summary.map((s) => <li key={s}>{s}</li>)}
      </ul>
    </section>
  );
}

/**
 * Texto completo, uma cláusula por seção recolhível: quem quer lê tudo,
 * quem está sobrecarregado vê só os títulos.
 */
export function TermDocument({ term, open = false }: { readonly term: ConsentTerm; readonly open?: boolean }) {
  return (
    <div className="flex flex-col gap-2">
      {term.clauses.map((clause, index) => (
        <details key={clause.id} open={open} className="group rounded-xl border border-line bg-surface">
          <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 px-3 py-2 md:px-4 text-base font-medium text-ink">
            <span className="text-ink-muted">{index + 1}.</span>
            <span className="flex flex-1 flex-col items-start gap-1">
              {clause.title}
              {KIND_LABEL[clause.acceptance] !== '' && (
                <span className="rounded-full bg-ceu-100 px-2 py-0.5 text-xs font-normal text-ceu-800">{KIND_LABEL[clause.acceptance]}</span>
              )}
            </span>
            <ChevronDown aria-hidden size={18} className="shrink-0 transition-transform group-open:rotate-180" />
          </summary>
          <div className="px-3 pb-4 md:px-4"><ClauseText clause={clause} /></div>
        </details>
      ))}
    </div>
  );
}
