import { Eye, Lock } from 'lucide-react';
import type { ConsentNoteField } from '@/domain/consent';
import { TextArea } from '../../atoms';
import { FormField } from '../../cells';

interface ConsentNotesEditorProps {
  readonly fields: readonly ConsentNoteField[];
  readonly value: Readonly<Record<string, string>>;
  readonly onChange: (next: Record<string, string>) => void;
  readonly errors?: Readonly<Record<string, string>>;
}

/**
 * Caixas abertas do termo: texto livre, opcional, com aviso claro de quem lê.
 * Ficam fora do aceite e podem ser editadas depois na página de privacidade.
 */
export function ConsentNotesEditor({ fields, value, onChange, errors = {} }: ConsentNotesEditorProps) {
  return (
    <div className="flex flex-col gap-5">
      {fields.map((field) => {
        const text = value[field.id] ?? '';
        return (
          <div key={field.id} className="flex flex-col gap-1.5">
            <FormField label={`${field.label} (opcional)`} hint={field.hint} error={errors[field.id]}>
              {({ inputId, describedBy, invalid }) => (
                <TextArea id={inputId} aria-describedby={describedBy} invalid={invalid} rows={4} maxLength={field.maxLength} value={text}
                  onChange={(e) => { onChange({ ...value, [field.id]: e.target.value }); }} />
              )}
            </FormField>
            <p className="flex items-center justify-between gap-3 text-sm text-ink-muted">
              <span className="inline-flex items-center gap-1.5">
                {field.visibility === 'somente_eu'
                  ? <><Lock aria-hidden size={14} /> Só você lê</>
                  : <><Eye aria-hidden size={14} /> Sua psicóloga vinculada também lê</>}
              </span>
              <span>{text.length}/{field.maxLength}</span>
            </p>
          </div>
        );
      })}
    </div>
  );
}
