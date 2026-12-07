import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm, type FieldPath } from 'react-hook-form';
import {
  EARLY_SIGN_LABEL, IMPACT_LABEL, LOAD_LABEL, RECOVERY_LABEL, SENSORY_LABEL, toOptions,
} from '@/domain/labels';
import {
  EARLY_SIGNS, IMPACT_LEVELS, LOAD_TRIGGERS, RECOVERY_STRATEGIES, SENSORY_TRIGGERS, ShutdownLogDraftSchema,
  type ShutdownLogDraft, type ShutdownLogDraftInput,
} from '@/domain/shutdown-log';
import { TextArea, ToggleChip } from '../atoms';
import { ChipGroup, ChoiceGroup, DurationPicker, FormField } from '../cells';
import { StepFlowTemplate } from '../templates/StepFlowTemplate';

const STEPS = ['O que aconteceu', 'Antes', 'Durante', 'Recuperação'] as const;

const STEP_FIELDS: ReadonlyArray<ReadonlyArray<FieldPath<ShutdownLogDraftInput>>> = [
  ['episodeKind', 'triggers'],
  ['earlySigns'],
  ['impact', 'communicationDuring', 'duration'],
  ['recovery', 'timeToBaseline', 'notes', 'shareWithPsychologist'],
];

const defaults = (): ShutdownLogDraftInput => ({
  episodeKind: 'shutdown',
  startedAt: new Date().toISOString(),
  triggers: { sensory: [], load: [] },
  earlySigns: [],
  impact: 'moderado',
  communicationDuring: 'reduzida',
  duration: { kind: 'nao_sei' },
  recovery: { strategies: [] },
  timeToBaseline: { kind: 'nao_sei' },
  shareWithPsychologist: true,
});

interface ShutdownLogFormProps {
  readonly onSubmit: (draft: ShutdownLogDraft) => Promise<void>;
}

/** Sistema: registro de shutdown e desregulação sensorial. Toque em vez de digitação. */
export function ShutdownLogForm({ onSubmit }: ShutdownLogFormProps) {
  const [step, setStep] = useState(0);
  const form = useForm<ShutdownLogDraftInput, unknown, ShutdownLogDraft>({
    resolver: zodResolver(ShutdownLogDraftSchema),
    defaultValues: defaults(),
  });
  const { control, formState } = form;

  const next = async () => {
    if (!(await form.trigger([...(STEP_FIELDS[step] ?? [])]))) return;
    if (step < STEPS.length - 1) { setStep(step + 1); return; }
    await form.handleSubmit(async (draft) => {
      await onSubmit(draft);
      form.reset(defaults());
      setStep(0);
    })();
  };

  return (
    <StepFlowTemplate
      title="Registrar shutdown ou sobrecarga"
      reassurance="Sem pressa. Toque no que reconhecer; você pode pular o que não souber."
      steps={STEPS}
      current={step}
      onBack={() => { setStep(Math.max(0, step - 1)); }}
      onNext={() => { void next(); }}
      submitting={formState.isSubmitting}
    >
      {step === 0 && (
        <>
          <Controller control={control} name="episodeKind" render={({ field }) => (
            <ChoiceGroup legend="O que foi?" value={field.value} onChange={field.onChange} options={[
              { value: 'shutdown', label: 'Shutdown' },
              { value: 'sobrecarga_sensorial', label: 'Sobrecarga sensorial' },
              { value: 'desregulacao', label: 'Desregulação' },
            ]} />
          )} />
          <Controller control={control} name="triggers.sensory" render={({ field }) => (
            <ChipGroup legend="Gatilhos dos sentidos" options={toOptions(SENSORY_LABEL, SENSORY_TRIGGERS)} value={field.value} onChange={field.onChange} />
          )} />
          <Controller control={control} name="triggers.load" render={({ field }) => (
            <ChipGroup legend="Sobrecarga social ou mental" options={toOptions(LOAD_LABEL, LOAD_TRIGGERS)} value={field.value} onChange={field.onChange} />
          )} />
        </>
      )}

      {step === 1 && (
        <Controller control={control} name="earlySigns" render={({ field }) => (
          <ChipGroup legend="Sinais que vieram antes" hint="Ajuda a reconhecer da próxima vez."
            options={toOptions(EARLY_SIGN_LABEL, EARLY_SIGNS)} value={field.value} onChange={field.onChange} />
        )} />
      )}

      {step === 2 && (
        <>
          <Controller control={control} name="impact" render={({ field }) => (
            <ChoiceGroup legend="Quanto isso afetou você?" value={field.value} onChange={field.onChange} options={toOptions(IMPACT_LABEL, IMPACT_LEVELS)} />
          )} />
          <Controller control={control} name="communicationDuring" render={({ field }) => (
            <ChoiceGroup legend="Como estava sua comunicação?" value={field.value} onChange={field.onChange} options={[
              { value: 'falada', label: 'Falando normalmente' }, { value: 'reduzida', label: 'Falando pouco' },
              { value: 'escrita_ou_gestos', label: 'Só escrita ou gestos' }, { value: 'sem_comunicacao', label: 'Sem comunicação' },
            ]} />
          )} />
          <Controller control={control} name="duration" render={({ field }) => (
            <DurationPicker legend="Quanto tempo durou o episódio?" value={field.value} onChange={field.onChange} />
          )} />
        </>
      )}

      {step === 3 && (
        <>
          <Controller control={control} name="recovery.strategies" render={({ field }) => (
            <ChipGroup legend="O que ajudou a recuperar?" options={toOptions(RECOVERY_LABEL, RECOVERY_STRATEGIES)} value={field.value} onChange={field.onChange} />
          )} />
          <Controller control={control} name="timeToBaseline" render={({ field }) => (
            <DurationPicker legend="Quanto tempo até voltar ao seu normal?" value={field.value} onChange={field.onChange} />
          )} />
          <Controller control={control} name="notes" render={({ field }) => (
            <FormField label="Quer acrescentar algo?" hint="Opcional.">
              {({ inputId, describedBy }) => (
                <TextArea id={inputId} aria-describedby={describedBy} rows={4}
                  value={field.value ?? ''} onChange={(e) => { field.onChange(e.currentTarget.value); }} onBlur={field.onBlur} />
              )}
            </FormField>
          )} />
          <Controller control={control} name="shareWithPsychologist" render={({ field }) => (
            <ToggleChip role="checkbox" label="Compartilhar com minha psicóloga" pressed={field.value} onToggle={() => { field.onChange(!field.value); }} />
          )} />
        </>
      )}
    </StepFlowTemplate>
  );
}
