import type { z } from 'zod';
import { safeJsonParse } from '@/lib/guards';

/**
 * Leitura validada do localStorage: o conteúdo é `unknown` até passar
 * pelo schema. Dados corrompidos viram o valor padrão, nunca um `any`.
 */
export function readValidated<S extends z.ZodType>(key: string, schema: S, fallback: z.output<S>): z.output<S> {
  const raw: unknown = safeJsonParse(globalThis.localStorage.getItem(key));
  const parsed = schema.safeParse(raw);
  return parsed.success ? parsed.data : fallback;
}

export function write(key: string, value: unknown): void {
  globalThis.localStorage.setItem(key, JSON.stringify(value));
}
