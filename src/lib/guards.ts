/** Type guards para dados vindos de fora (storage, rede, eventos). */
export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const isNonEmptyString = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0;

/** Exaustividade em discriminated unions: falha de compilação se um caso faltar. */
export function assertNever(value: never): never {
  throw new Error(`Caso não tratado: ${JSON.stringify(value)}`);
}

/** Lê JSON sem confiar no conteúdo: o retorno é `unknown` e precisa de validação. */
export function safeJsonParse(raw: string | null): unknown {
  if (raw === null) return undefined;
  try {
    const parsed: unknown = JSON.parse(raw);
    return parsed;
  } catch {
    return undefined;
  }
}
