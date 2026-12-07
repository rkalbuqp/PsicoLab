import type { PastelTone } from '@/domain/schema-board';

/** Classes por tom pastel. Record garante cobertura de todos os tons. */
export const TONE_CLASS: Record<PastelTone, { readonly box: string; readonly header: string; readonly swatch: string }> = {
  lavanda: { box: 'bg-lavanda-100 border-lavanda-500', header: 'text-lavanda-800', swatch: 'bg-lavanda-200' },
  salvia: { box: 'bg-salvia-100 border-salvia-500', header: 'text-salvia-800', swatch: 'bg-salvia-200' },
  pessego: { box: 'bg-pessego-100 border-pessego-500', header: 'text-pessego-800', swatch: 'bg-pessego-200' },
  ceu: { box: 'bg-ceu-100 border-ceu-500', header: 'text-ceu-800', swatch: 'bg-ceu-200' },
  rosa: { box: 'bg-rosa-100 border-rosa-500', header: 'text-rosa-800', swatch: 'bg-rosa-200' },
  manteiga: { box: 'bg-manteiga-100 border-manteiga-500', header: 'text-manteiga-800', swatch: 'bg-manteiga-200' },
  neutro: { box: 'bg-surface border-line', header: 'text-ink-muted', swatch: 'bg-surface-sunken' },
};

export const TONE_LABEL: Record<PastelTone, string> = {
  lavanda: 'Lavanda', salvia: 'Sálvia', pessego: 'Pêssego', ceu: 'Céu', rosa: 'Rosa', manteiga: 'Manteiga', neutro: 'Neutro',
};
