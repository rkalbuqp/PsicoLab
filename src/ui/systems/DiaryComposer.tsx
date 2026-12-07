import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { DiaryDraftSchema, type DiaryDraft, type DiaryDraftInput } from '@/domain/notebook';
import { Button, TextArea, TextInput } from '../atoms';
import { FormField } from '../cells';

/** Sistema: o paciente escreve no próprio diário. Só o corpo é obrigatório. */
export function DiaryComposer({ onSubmit }: { readonly onSubmit: (draft: DiaryDraft) => Promise<void> }) {
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<DiaryDraftInput, unknown, DiaryDraft>({
    resolver: zodResolver(DiaryDraftSchema),
    defaultValues: { title: '', body: '' },
  });
  return (
    <form noValidate className="flex flex-col gap-4"
      onSubmit={(e) => { void handleSubmit(async (d) => { await onSubmit(d); reset(); })(e); }}>
      <FormField label="Título" hint="Opcional.">
        {({ inputId, describedBy }) => <TextInput id={inputId} aria-describedby={describedBy} {...register('title')} />}
      </FormField>
      <FormField label="O que você quer registrar?" error={errors.body?.message}>
        {({ inputId, describedBy, invalid }) => (
          <TextArea id={inputId} aria-describedby={describedBy} invalid={invalid} rows={6} placeholder="Escreva do seu jeito…" {...register('body')} />
        )}
      </FormField>
      <p className="text-sm text-ink-muted">Sua psicóloga lê tudo o que você escreve aqui.</p>
      <Button type="submit" variant="primary" size="lg" disabled={isSubmitting}>Salvar no caderno</Button>
    </form>
  );
}
