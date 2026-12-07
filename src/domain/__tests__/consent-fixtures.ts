import { emptyDecision, requiredClauseIds, type ConsentDecision, type ConsentTerm } from '../consent';

/** Decisão com todas as cláusulas destacadas marcadas e o termo aceito. */
export function acceptedDecision(term: ConsentTerm): ConsentDecision {
  const base = emptyDecision(term);
  return {
    ...base,
    generalAccepted: true,
    clauses: { ...base.clauses, ...Object.fromEntries(requiredClauseIds(term).map((id) => [id, true])) },
  };
}
