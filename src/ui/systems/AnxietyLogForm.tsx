import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm, type FieldPath } from 'react-hook-form';
import {
  AnxietyLogDraftSchema, COGNITIVE_SYMPTOMS, COPING_STRATEGIES, EMOTIONAL_SYMPTOMS, PHYSICAL_SYMPTOMS, SUPPORT_SOURCES,
  type AnxietyLogDraft, type AnxietyLogDraftInput,
} from '@/domain/anxiety-log';
import {
  COGNITIVE_LABEL, COPING_LABEL, EMOTIONAL_LABEL, PHYSICAL_LABEL, SUPPORT_LABEL, toOptions,
} from '@/domain/labels';
import { isoToLocalInput, localInputToIso } from '@/lib/datetime';
import { TextArea, TextInput, ToggleChip } from '../atoms';
import { ChipGroup, ChoiceGroup, DurationPicker, FormField, IntensityScale } from '../cells';
import { StepFlowTemplate } from '../templates/StepFlowTemplate';

const STEPS = ['O que notei', 'O que fiz', 'Quanto durou', 'Como me senti'] as const;

/** Campos validados ao avançar de cada etapa. */
const STEP_FIELDS: ReadonlyArray<ReadonlyArray<FieldPath<AnxietyLogDraftInput>>> = [
  ['episodeKind', 'symptoms'],
  ['coping'],
  ['startedAt', 'duration', 'peakIntensity'],
  ['feltDuring', 'shareWithPsychologist'],
];

const defaults = (): AnxietyLogDraftInput => ({
  episodeKind: 'ansiedade',
  startedAt: new Date().toISOString(),
  symptoms: { physical: [], cognitive: [], emotional: [] },
  coping: { strategies: [], effect: 'nao_sei', support: [] },
  duration: { kind: 'nao_sei' },
  peakIntensity: 5,
  shareWithPsychologist: true,
});

interface AnxietyLogFormProps {
  readonly onSubmit: (draft: AnxietyLogDraft) => Promise<void>;
}

/** Sistema: registro de ansiedade / crise de pânico em quatro passos curtos. */
export function AnxietyLogForm({ onSubmit }: AnxietyLogFormProps) {
  const [step, setStep] = useState(0);
  const form = useForm<AnxietyLogDraftInput, unknown, AnxietyLogDraft>({
    resolver: zodResolver(AnxietyLogDraftSchema),
    defaultValues: defaults(),
  });
  const { control, formState } = form;

  const next = async () => {
    const fields = STEP_FIELDS[step] ?? [];
    if (!(await form.trigger([...fields]))) return;
    if (step < STEPS.length - 1) { setStep(step + 1); return; }
    await form.handleSubmit(async (draft) => {
      await onSubmit(draft);
      form.reset(defaults());
      setStep(0);
    })();
  };

  return (
    <StepFlowTemplate
      title="Registrar ansiedade ou pânico"
      reassurance="Responda só o que conseguir. Tudo aqui é opcional, exceto marcar algo que você sentiu."
      steps={STEPS}
      current={step}
      onBack={() => { setStep(Math.max(0, step - 1)); }}
      onNext={() => { void next(); }}
      submitting={formState.isSubmitting}
    >
      {step === 0 && (
        <>
          <Controller control={control} name="episodeKind" render={({ field }) => (
            <ChoiceGroup legend="Como você chamaria o que aconteceu?" value={field.value} onChange={field.onChange}
              options={[{ value: 'ansiedade', label: 'Crise de ansiedade' }, { value: 'panico', label: 'Crise de pânico' }]} />
          )} />
          <Controller control={control} name="symptoms.physical" render={({ field, fieldState }) => (
            <ChipGroup legend="No corpo" options={toOptions(PHYSICAL_LABEL, PHYSICAL_SYMPTOMS)}
              value={field.value} onChange={field.onChange} error={fieldState.error?.message} />
          )} />
          <Controller control={control} name="symptoms.cognitive" render={({ field }) => (
            <ChipGroup legend="Nos pensamentos" options={toOptions(COGNITIVE_LABEL, COGNITIVE_SYMPTOMS)} value={field.value} onChange={field.onChange} />
          )} />
          <Controller control={control} name="symptoms.emotional" render={({ field }) => (
            <ChipGroup legend="Nas emoções" options={toOptions(EMOTIONAL_LABEL, EMOTIONAL_SYMPTOMS)} value={field.value} onChange={field.onChange} />
          )} />
        </>
      )}

      {step === 1 && (
        <>
          <Controller control={control} name="coping.strategies" render={({ field }) => (
            <ChipGroup legend="O que você fez para lidar?" options={toOptions(COPING_LABEL, COPING_STRATEGIES)} value={field.value} onChange={field.onChange} />
          )} />
          <Controller control={control} name="coping.effect" render={({ field }) => (
            <ChoiceGroup legend="Isso ajudou?" value={field.value} onChange={field.onChange} options={[
              { value: 'ajudou', label: 'Ajudou' }, { value: 'ajudou_um_pouco', label: 'Um pouco' },
              { value: 'nao_ajudou', label: 'Não ajudou' }, { value: 'nao_sei', label: 'Não sei' },
            ]} />
          )} />
          <Controller control={control} name="coping.support" render={({ field }) => (
            <ChipGroup legend="Quem estava com você?" options={toOptions(SUPPORT_LABEL, SUPPORT_SOURCES)} value={field.value} onChange={field.onChange} />
          )} />
        </>
      )}

      {step === 2 && (
        <>
          <Controller control={control} name="startedAt" render={({ field, fieldState }) => (
            <FormField label="Quando começou?" error={fieldState.error?.message}>
              {({ inputId, describedBy, invalid }) => (
                <TextInput id={inputId} type="datetime-local" aria-describedby={describedBy} invalid={invalid}
                  value={isoToLocalInput(field.value)}
                  onChange={(e) => { const iso = localInputToIso(e.currentTarget.value); if (iso !== null) field.onChange(iso); }} />
              )}
            </FormField>
          )} />
          <Controller control={control} name="duration" render={({ field }) => (
            <DurationPicker legend="Quanto tempo duraram os sintomas?" value={field.value} onChange={field.onChange} />
          )} />
          <Controller control={control} name="peakIntensity" render={({ field }) => (
            <IntensityScale label="Intensidade no pior momento" value={field.value} onChange={field.onChange} />
          )} />
        </>
      )}

      {step === 3 && (
        <>
          <Controller control={control} name="feltDuring" render={({ field, fieldState }) => (
            <FormField label="O que você sentiu durante a crise?" hint="Com suas palavras. Pode ser curto." error={fieldState.error?.message}>
              {({ inputId, describedBy, invalid }) => (
                <TextArea id={inputId} aria-describedby={describedBy} invalid={invalid} rows={5}
                  value={field.value ?? ''} onChange={(e) => { field.onChange(e.currentTarget.value); }} onBlur={field.onBlur} />
              )}
            </FormField>
          )} />
          <Controller control={control} name="shareWithPsychologist" render={({ field }) => (
            <div className="flex flex-col gap-2">
              <ToggleChip role="checkbox" label="Compartilhar com minha psicóloga" pressed={field.value}
                onToggle={() => { field.onChange(!field.value); }} />
              <p className="text-sm text-ink-muted">Se desmarcar, o registro fica só para você.</p>
            </div>
          )} />
        </>
      )}
    </StepFlowTemplate>
  );
}
