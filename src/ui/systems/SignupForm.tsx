import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm, useWatch, type UseFormRegisterReturn } from 'react-hook-form';
import { CRP_REGIONS, UFS } from '@/domain/crp';
import {
  PatientSignupSchema, PsychologistSignupSchema,
  type PatientSignupInput, type PsychologistSignupInput, type Role, type Signup,
} from '@/domain/user';
import { Button, FieldMessage, TextInput, ToggleChip } from '../atoms';
import { ChoiceGroup, FormField } from '../cells';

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
      defaultValues: { role: 'paciente', displayName: '', email: '', password: '', acceptTerms: false },
    });
  return (
    <form noValidate className="flex flex-col gap-5" onSubmit={(e) => { void handleSubmit(async (v) => { setServerError(await onSubmit(v)); })(e); }}>
      <CommonFields register={register} errors={errors} />
      <Controller control={control} name="acceptTerms" render={({ field, fieldState }) => (
        <TermsField value={field.value} onChange={field.onChange} error={fieldState.error?.message} />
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
      defaultValues: { role: 'psicologo', displayName: '', email: '', password: '', uf: 'SP', crp: '', acceptTerms: false },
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
      <Controller control={control} name="acceptTerms" render={({ field, fieldState }) => (
        <TermsField value={field.value} onChange={field.onChange} error={fieldState.error?.message} />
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

/* Aceite dos termos: célula controlada, ligada a cada formulário por <Controller>. */
interface TermsFieldProps {
  readonly value: boolean;
  readonly onChange: (next: boolean) => void;
  readonly error: string | undefined;
}

function TermsField({ value, onChange, error }: TermsFieldProps) {
  return (
    <div className="flex flex-col gap-2">
      <ToggleChip role="checkbox" label="Li e aceito os termos e a política de privacidade" pressed={value}
        onToggle={() => { onChange(!value); }} />
      {error !== undefined && <FieldMessage id="terms-error" tone="error">{error}</FieldMessage>}
    </div>
  );
}
