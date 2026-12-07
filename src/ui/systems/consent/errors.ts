import { z } from 'zod';
import type { ConsentErrors } from './ConsentPanel';

const Message = z.object({ message: z.string() }).transform((m) => m.message);
const MessageMap = z.record(z.string(), Message);

const ErrorTree = z.object({
  termVersion: Message.optional().catch(undefined),
  generalAccepted: Message.optional().catch(undefined),
  guardianName: Message.optional().catch(undefined),
  clauses: MessageMap.catch({}).default({}),
  notes: MessageMap.catch({}).default({}),
});

/**
 * Converte a árvore de erros do formulário (formato do React Hook Form, aqui
 * tratada como `unknown`) nas mensagens que o painel do termo mostra.
 */
export function toConsentErrors(tree: unknown): ConsentErrors {
  const parsed = ErrorTree.safeParse(tree ?? {});
  return parsed.success ? parsed.data : { clauses: {}, notes: {} };
}

/** Converte os problemas da validação Zod (fora de formulário) no mesmo formato. */
export function issuesToConsentErrors(issues: readonly z.core.$ZodIssue[]): ConsentErrors {
  const clauses: Record<string, string> = {};
  const notes: Record<string, string> = {};
  let termVersion: string | undefined;
  let generalAccepted: string | undefined;
  let guardianName: string | undefined;
  for (const issue of issues) {
    const [head, key] = issue.path;
    if (head === 'clauses' && typeof key === 'string') clauses[key] = issue.message;
    else if (head === 'notes' && typeof key === 'string') notes[key] = issue.message;
    else if (head === 'termVersion') termVersion = issue.message;
    else if (head === 'generalAccepted') generalAccepted = issue.message;
    else if (head === 'guardianName') guardianName = issue.message;
  }
  return { clauses, notes, termVersion, generalAccepted, guardianName };
}
