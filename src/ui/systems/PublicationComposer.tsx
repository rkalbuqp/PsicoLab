import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { PublicationDraftSchema, type PublicationDraft, type PublicationDraftInput } from '@/domain/notebook';
import { Button, TextArea, TextInput } from '../atoms';
import { FileDropZone, FormField } from '../cells';

interface PublicationComposerProps {
  readonly onSubmit: (draft: PublicationDraft, files: readonly File[]) => Promise<void>;
}

const emptyReference = { authors: '', title: '', year: '', source: '', url: '' } as const;

/** Sistema: a psicóloga publica texto, arquivos e referências no caderno do paciente. */
export function PublicationComposer({ onSubmit }: PublicationComposerProps) {
  const [files, setFiles] = useState<File[]>([]);
  const { register, control, handleSubmit, reset, formState: { errors, isSubmitting } } =
    useForm<PublicationDraftInput, unknown, PublicationDraft>({
      resolver: zodResolver(PublicationDraftSchema),
      defaultValues: { title: '', body: '', references: [] },
    });
  const references = useFieldArray({ control, name: 'references' });

  return (
    <form noValidate className="flex flex-col gap-5"
      onSubmit={(e) => { void handleSubmit(async (d) => { await onSubmit(d, files); reset(); setFiles([]); })(e); }}>
      <FormField label="Título" error={errors.title?.message}>
        {({ inputId, describedBy, invalid }) => <TextInput id={inputId} aria-describedby={describedBy} invalid={invalid} {...register('title')} />}
      </FormField>
      <FormField label="Texto" hint="Opcional. Uma orientação, um contexto para o material ou um recado.">
        {({ inputId, describedBy }) => <TextArea id={inputId} aria-describedby={describedBy} rows={4} {...register('body')} />}
      </FormField>

      <FileDropZone files={files} onChange={setFiles} />

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 text-base font-semibold text-ink">Referências bibliográficas</legend>
        {references.fields.map((field, i) => {
          const refErrors = errors.references?.[i];
          return (
            <div key={field.id} className="grid gap-3 rounded-2xl border border-line bg-surface p-4 md:grid-cols-2">
              <FormField label="Autoria" error={refErrors?.authors?.message}>
                {({ inputId, describedBy, invalid }) => <TextInput id={inputId} aria-describedby={describedBy} invalid={invalid} placeholder="Sobrenome, Nome" {...register(`references.${i}.authors`)} />}
              </FormField>
              <FormField label="Título" error={refErrors?.title?.message}>
                {({ inputId, describedBy, invalid }) => <TextInput id={inputId} aria-describedby={describedBy} invalid={invalid} {...register(`references.${i}.title`)} />}
              </FormField>
              <FormField label="Fonte" hint="Editora, revista ou site.">
                {({ inputId, describedBy }) => <TextInput id={inputId} aria-describedby={describedBy} {...register(`references.${i}.source`)} />}
              </FormField>
              <FormField label="Ano" error={refErrors?.year?.message}>
                {({ inputId, describedBy, invalid }) => <TextInput id={inputId} aria-describedby={describedBy} invalid={invalid} inputMode="numeric" {...register(`references.${i}.year`)} />}
              </FormField>
              <div className="md:col-span-2">
                <FormField label="Link" hint="Opcional." error={refErrors?.url?.message}>
                  {({ inputId, describedBy, invalid }) => <TextInput id={inputId} aria-describedby={describedBy} invalid={invalid} type="url" placeholder="https://" {...register(`references.${i}.url`)} />}
                </FormField>
              </div>
              <Button variant="ghost" className="md:col-span-2 md:justify-self-start" icon={<Trash2 aria-hidden size={18} />}
                onClick={() => { references.remove(i); }}>
                Remover referência
              </Button>
            </div>
          );
        })}
        <Button variant="secondary" className="self-start" icon={<Plus aria-hidden size={18} />} onClick={() => { references.append({ ...emptyReference }); }}>
          Adicionar referência
        </Button>
      </fieldset>

      <p className="text-sm text-ink-muted">O paciente verá esta publicação no caderno dele. Anotações e quadros continuam só com você.</p>
      <Button type="submit" variant="primary" size="lg" disabled={isSubmitting}>Publicar no caderno</Button>
    </form>
  );
}
