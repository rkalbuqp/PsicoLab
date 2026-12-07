import { z } from 'zod';
import { err, ok, type Result } from '@/lib/result';

/** Unidades federativas brasileiras. */
export const UFS = [
  'AC', 'AL', 'AM', 'AP', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MG', 'MS', 'MT', 'PA',
  'PB', 'PE', 'PI', 'PR', 'RJ', 'RN', 'RO', 'RR', 'RS', 'SC', 'SE', 'SP', 'TO',
] as const;
export type Uf = (typeof UFS)[number];
export const UfSchema = z.enum(UFS);

/**
 * Jurisdição de cada Conselho Regional de Psicologia.
 * Fonte: CFP, "Conselhos pelo Brasil" (consultado em 07/12/2026).
 */
export const CRP_REGIONS = {
  '01': ['DF'], '02': ['PE'], '03': ['BA'], '04': ['MG'], '05': ['RJ'], '06': ['SP'],
  '07': ['RS'], '08': ['PR'], '09': ['GO'], '10': ['PA', 'AP'], '11': ['CE'], '12': ['SC'],
  '13': ['PB'], '14': ['MS'], '15': ['AL'], '16': ['ES'], '17': ['RN'], '18': ['MT'],
  '19': ['SE'], '20': ['AM', 'RR'], '21': ['PI'], '22': ['MA'], '23': ['TO'], '24': ['AC', 'RO'],
} as const satisfies Record<string, readonly Uf[]>;

export type CrpRegion = keyof typeof CRP_REGIONS;

const isCrpRegion = (value: string): value is CrpRegion => Object.hasOwn(CRP_REGIONS, value);

/** CRP já normalizado e validado. */
export interface Crp {
  readonly region: CrpRegion;
  /** Número de inscrição, só dígitos, sem zeros à esquerda. */
  readonly registration: string;
  /** Forma canônica para exibição e unicidade no banco: "06/123456". */
  readonly formatted: `${CrpRegion}/${string}`;
}

export type CrpValidationError =
  | { readonly kind: 'vazio' }
  | { readonly kind: 'formato_invalido' }
  | { readonly kind: 'regiao_inexistente'; readonly region: string }
  | { readonly kind: 'inscricao_invalida' }
  | { readonly kind: 'uf_incompativel'; readonly region: CrpRegion; readonly uf: Uf; readonly expected: readonly Uf[] };

/**
 * Aceita as grafias comuns: "06/123456", "CRP 06/123456", "CRP-06 123456", "6/123456".
 * Exige separador entre região e inscrição para não haver ambiguidade.
 */
const CRP_PATTERN = /^(?:CRP\s*[-:]?\s*)?(\d{1,2})\s*[/\-.\s]\s*(\d{1,6})$/i;

/** `uf` indefinida valida só formato e região (validação de campo, antes de saber a UF). */
export function parseCrp(raw: string, uf: Uf | undefined): Result<Crp, CrpValidationError> {
  const input = raw.trim();
  if (input.length === 0) return err({ kind: 'vazio' });

  const match = CRP_PATTERN.exec(input);
  const regionDigits = match?.[1];
  const registrationDigits = match?.[2];
  if (regionDigits === undefined || registrationDigits === undefined) {
    return err({ kind: 'formato_invalido' });
  }

  const region = regionDigits.padStart(2, '0');
  if (!isCrpRegion(region)) return err({ kind: 'regiao_inexistente', region });

  const registration = registrationDigits.replace(/^0+/, '');
  if (registration.length < 3) return err({ kind: 'inscricao_invalida' });

  const expected: readonly Uf[] = CRP_REGIONS[region];
  if (uf !== undefined && !expected.includes(uf)) {
    return err({ kind: 'uf_incompativel', region, uf, expected });
  }

  return ok({ region, registration, formatted: `${region}/${registration}` });
}

export function crpErrorMessage(error: CrpValidationError): string {
  switch (error.kind) {
    case 'vazio':
      return 'Informe seu CRP.';
    case 'formato_invalido':
      return 'Use o formato região/inscrição, por exemplo 06/123456.';
    case 'regiao_inexistente':
      return `Não existe Conselho Regional ${error.region}. As regiões vão de 01 a 24.`;
    case 'inscricao_invalida':
      return 'O número de inscrição parece curto demais.';
    case 'uf_incompativel':
      return `O CRP ${error.region} atende ${error.expected.join(' e ')}, não ${error.uf}. Confira a UF de atuação.`;
  }
}

/** Situação da verificação manual/automática junto ao cadastro do CFP. */
export const CRP_VERIFICATION_STATUS = ['pendente', 'verificado', 'rejeitado'] as const;
export type CrpVerificationStatus = (typeof CRP_VERIFICATION_STATUS)[number];
