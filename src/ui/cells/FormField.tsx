import { useId, type ReactNode } from 'react';
import { FieldMessage, Label } from '../atoms';

interface FormFieldProps {
  readonly label: string;
  readonly hint?: string;
  readonly error?: string | undefined;
  /** Recebe os ids para ligar label, dica e erro ao controle (acessibilidade). */
  readonly children: (ids: { inputId: string; describedBy: string | undefined; invalid: boolean }) => ReactNode;
}

/** Célula: rótulo + controle + dica/erro, com as associações ARIA prontas. */
export function FormField({ label, hint, error, children }: FormFieldProps) {
  const inputId = useId();
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;
  const describedBy = [hint === undefined ? null : hintId, error === undefined ? null : errorId]
    .filter((v): v is string => v !== null)
    .join(' ');
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={inputId}>{label}</Label>
      {hint !== undefined && <FieldMessage id={hintId} tone="hint">{hint}</FieldMessage>}
      {children({ inputId, describedBy: describedBy.length > 0 ? describedBy : undefined, invalid: error !== undefined })}
      {error !== undefined && <FieldMessage id={errorId} tone="error">{error}</FieldMessage>}
    </div>
  );
}
