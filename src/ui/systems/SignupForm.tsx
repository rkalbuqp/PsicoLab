import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm, useWatch, type UseFormRegisterReturn } from 'react-hook-form';
import { emptyDecision } from '@/domain/consent';
import { PATIENT_TERM, PSYCHOLOGIST_TERM } from '@/domain/consent-texts';
import { CRP_REGIONS, UFS } from '@/domain/crp';
import {
  PatientSignupSchema, PsychologistSignupSchema,
  type PatientSignupInput, type PsychologistSignupInput, type Role, type Signup,
} from '@/domain/user';
import { Button, FieldMessage, TextInput } from '../atoms';
import { ChoiceGroup, FormField } from '../cells';
import { ConsentPanel } from './consent/ConsentPanel';
import { toConsentErrors } from './consent/errors';

interface SignupFormProps {
  readonly onSubmit: (input: Signup) => Promise<string | null>;
}

/** Sistema: cadastro com escolha de papel. Psicólogo exige CRP válido para a UF. */
export function SignupForm({ onSubmit }: SignupFormProps) {
  const [role, setRole] = useState<Role>('paciente');
  return (
    <div className="flex flex-col gap-6">
      <ChoiceGroup<Role> legend="Você é…" value={role} onChange={setRole} options={[
        { value: 'paciente', label: 'Paciente' }, { value: 'psicologo', label: 'Psicólogo(a)' },
      ]} />
      {role === 'paciente' ? <PatientSignup onSubmit={onSubmit} /> : <PsychologistSignup onSubmit={onSubmit} />}
    </div>
  );
}

function PatientSignup({ onSubmit }: SignupFormProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const { register, handleSubmit, control, formState: { errors, isSubmitting } } =
    useForm<PatientSignupInput, unknown, Signup>({
      resolver: zodResolver(PatientSignupSchema),
      defaultValues: { role: 'paciente', displayName: '', email: '', password: '', consent: emptyDecision(PATIENT_TERM) },
    });
  return (
    <form noValidate className="flex flex-col gap-5" onSubmit={(e) => { void handleSubmit(async (v) => { setServerError(await onSubmit(v)); })(e); }}>
      <CommonFields register={register} errors={errors} />
      <Controller control={control} name="consent" render={({ field }) => (
        <ConsentPanel term={PATIENT_TERM} value={field.value} onChange={field.onChange} errors={toConsentErrors(errors.consent)} />
      )} />
      {serverError !== null && <FieldMessage id="server-err" tone="error">{serverError}</FieldMessage>}
      <Button type="submit" variant="primary" size="lg" disabled={isSubmitting}>Criar conta</Button>
    </form>
  );
}

function PsychologistSignup({ onSubmit }: SignupFormProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const { register, handleSubmit, control, formState: { errors, isSubmitting } } =
    useForm<PsychologistSignupInput, unknown, Signup>({
      resolver: zodResolver(PsychologistSignupSchema),
      defaultValues: { role: 'psicologo', displayName: '', email: '', password: '', uf: 'SP', crp: '', consent: emptyDecision(PSYCHOLOGIST_TERM) },
    });
  const uf = useWatch({ control, name: 'uf' });
  const regionsForUf = Object.entries(CRP_REGIONS).filter(([, ufs]) => ufs.some((u) => u === uf)).map(([r]) => r);

  return (
    <form noValidate className="flex flex-col gap-5" onSubmit={(e) => { void handleSubmit(async (v) => { setServerError(await onSubmit(v)); })(e); }}>
      <CommonFields register={register} errors={errors} />
      <FormField label="UF de atuação" error={errors.uf?.message}>
        {({ inputId, describedBy }) => (
          <select id={inputId} aria-describedby={describedBy} {...register('uf')}
            className="min-h-12 w-full rounded-soft border border-line bg-surface px-4 text-base text-ink">
            {UFS.map((u) => <option key={u} value={u}>{u}</option>)}
          </select>
        )}
      </FormField>
      <FormField label="CRP" hint={`Formato região/inscrição. Em ${uf}, a região é ${regionsForUf.join(' ou ')}: ex. ${regionsForUf[0] ?? '06'}/123456.`} error={errors.crp?.message}>
        {({ inputId, describedBy, invalid }) => (
          <TextInput id={inputId} aria-describedby={describedBy} invalid={invalid} inputMode="numeric" autoComplete="off" {...register('crp')} />
        )}
      </FormField>
      <p className="rounded-xl bg-ceu-100 px-4 py-3 text-sm text-ceu-800">
        Depois do cadastro, o CRP passa por verificação. Enquanto isso, você já pode montar quadros, mas ainda não vê dados de pacientes.
      </p>
      <Controller control={control} name="consent" render={({ field }) => (
        <ConsentPanel term={PSYCHOLOGIST_TERM} value={field.value} onChange={field.onChange} errors={toConsentErrors(errors.consent)} />
      )} />
      {serverError !== null && <FieldMessage id="server-err-p" tone="error">{serverError}</FieldMessage>}
      <Button type="submit" variant="primary" size="lg" disabled={isSubmitting}>Criar conta profissional</Button>
    </form>
  );
}

/* Campos comuns aos dois papéis, tipados pelo subconjunto compartilhado. */
type CommonKeys = 'displayName' | 'email' | 'password';
interface CommonFieldsProps {
  readonly register: (name: CommonKeys) => UseFormRegisterReturn;
  readonly errors: Partial<Record<CommonKeys, { message?: string | undefined } | undefined>>;
}

function CommonFields({ register, errors }: CommonFieldsProps) {
  return (
    <>
      <FormField label="Nome" hint="Como prefere ser chamado(a)." error={errors.displayName?.message}>
        {({ inputId, describedBy, invalid }) => <TextInput id={inputId} aria-describedby={describedBy} invalid={invalid} autoComplete="name" {...register('displayName')} />}
      </FormField>
      <FormField label="E-mail" error={errors.email?.message}>
        {({ inputId, describedBy, invalid }) => <TextInput id={inputId} aria-describedby={describedBy} invalid={invalid} type="email" autoComplete="email" {...register('email')} />}
      </FormField>
      <FormField label="Senha" hint="Pelo menos 10 caracteres, com letras e números." error={errors.password?.message}>
        {({ inputId, describedBy, invalid }) => <TextInput id={inputId} aria-describedby={describedBy} invalid={invalid} type="password" autoComplete="new-password" {...register('password')} />}
      </FormField>
    </>
  );
}
