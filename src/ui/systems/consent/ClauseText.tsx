import type { ConsentClause } from '@/domain/consent';

/** Parágrafos de uma cláusula e, em letra menor, o fundamento normativo. */
export function ClauseText({ clause }: { readonly clause: ConsentClause }) {
  return (
    <div className="flex flex-col gap-2 text-base leading-relaxed text-ink">
      {clause.paragraphs.map((p) => <p key={p}>{p}</p>)}
      {clause.basis !== undefined && <p className="text-sm text-ink-muted">Base: {clause.basis}</p>}
    </div>
  );
}
