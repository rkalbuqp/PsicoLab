import { z } from 'zod';
import { consentDecisionSchema } from './consent';
import { PATIENT_TERM, PSYCHOLOGIST_TERM } from './consent-texts';
import { crpErrorMessage, parseCrp, UfSchema, type Crp, type CrpVerificationStatus, type Uf } from './crp';
import type { IsoDateTime, PatientId, PsychologistId } from './ids';

export const ROLES = ['paciente', 'psicologo'] as const;
export type Role = (typeof ROLES)[number];

interface UserBase {
  readonly email: string;
  readonly displayName: string;
  readonly createdAt: IsoDateTime;
}

/** Usuário do sistema: o papel é o discriminante e define os campos disponíveis. */
export type User =
  | (UserBase & {
      readonly role: 'paciente';
      readonly id: PatientId;
      /** Preferências de acessibilidade que a interface respeita. */
      readonly preferences: AccessibilityPreferences;
    })
  | (UserBase & {
      readonly role: 'psicologo';
      readonly id: PsychologistId;
      readonly crp: Crp;
      readonly uf: Uf;
      readonly crpStatus: CrpVerificationStatus;
    });

export type Patient = Extract<User, { role: 'paciente' }>;
export type Psychologist = Extract<User, { role: 'psicologo' }>;

export interface AccessibilityPreferences {
  readonly reduceMotion: boolean;
  readonly fontScale: 1 | 1.15 | 1.3;
  /** Mostra um passo por vez nos registros, para momentos de sobrecarga. */
  readonly oneStepAtATime: boolean;
}

/**
 * Vínculo terapêutico. Com o vínculo ativo, a psicóloga tem acesso total
 * ao que o paciente registra; o paciente nunca vê o lado da psicóloga.
 */
export interface CareLink {
  readonly patientId: PatientId;
  readonly psychologistId: PsychologistId;
  readonly status: 'convite_enviado' | 'ativo' | 'encerrado';
}

/* ---------------- Cadastro ---------------- */

const PasswordSchema = z
  .string()
  .min(10, 'Use pelo menos 10 caracteres.')
  .regex(/[A-Za-z]/, 'Inclua ao menos uma letra.')
  .regex(/\d/, 'Inclua ao menos um número.');

const SignupBaseSchema = z.object({
  displayName: z.string().trim().min(2, 'Como você gostaria de ser chamado(a)?').max(80),
  email: z.email('E-mail inválido.'),
  password: PasswordSchema,
});

/** O aceite do termo faz parte do cadastro: sem as cláusulas destacadas, não há conta. */
export const PatientSignupSchema = SignupBaseSchema.extend({
  role: z.literal('paciente'),
  consent: consentDecisionSchema(PATIENT_TERM),
});

/**
 * Cadastro de psicólogo: CRP obrigatório, validado em formato e em
 * consistência com a UF de atuação. A saída já traz o CRP normalizado.
 */
const CrpFieldSchema = z
  .string()
  .trim()
  .superRefine((raw, ctx) => {
    const parsed = parseCrp(raw, undefined);
    if (!parsed.ok) ctx.addIssue({ code: 'custom', message: crpErrorMessage(parsed.error) });
  });

/** Mensagem da checagem CRP × UF a partir da entrada crua (`unknown`). */
function crpConsistencyMessage(input: unknown): string {
  const fields = z.object({ crp: z.string(), uf: UfSchema }).safeParse(input);
  if (!fields.success) return 'Confira o CRP e a UF.';
  const parsed = parseCrp(fields.data.crp, fields.data.uf);
  return parsed.ok ? 'Confira o CRP e a UF.' : crpErrorMessage(parsed.error);
}

/**
 * Cadastro de psicólogo: CRP obrigatório, validado em formato e região no
 * campo e, em seguida, em consistência com a UF de atuação. A saída já
 * traz o CRP normalizado (`Crp`), nunca a string digitada.
 */
export const PsychologistSignupSchema = SignupBaseSchema.extend({
  role: z.literal('psicologo'),
  uf: UfSchema,
  crp: CrpFieldSchema,
  consent: consentDecisionSchema(PSYCHOLOGIST_TERM),
})
  .refine((value) => parseCrp(value.crp, value.uf).ok, {
    path: ['crp'],
    // Roda mesmo se nome/e-mail/senha tiverem erro, para mostrar tudo de uma vez.
    when: (payload) => !payload.issues.some((i) => i.path?.[0] === 'crp' || i.path?.[0] === 'uf'),
    error: (issue) => crpConsistencyMessage(issue.input),
  })
  .transform((value, ctx) => {
    const parsed = parseCrp(value.crp, value.uf);
    if (!parsed.ok) {
      ctx.addIssue({ code: 'custom', path: ['crp'], message: crpErrorMessage(parsed.error) });
      return z.NEVER;
    }
    return { ...value, crp: parsed.value };
  });

export const SignupSchema = z.discriminatedUnion('role', [PatientSignupSchema, PsychologistSignupSchema]);

export type PatientSignupInput = z.input<typeof PatientSignupSchema>;
export type PsychologistSignupInput = z.input<typeof PsychologistSignupSchema>;
export type PsychologistSignup = z.output<typeof PsychologistSignupSchema>;
export type Signup = z.output<typeof SignupSchema>;
