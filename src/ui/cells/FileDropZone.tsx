import { Paperclip, X } from 'lucide-react';
import { useId, useState, type DragEvent } from 'react';
import {
  MAX_ATTACHMENTS_PER_POST, MAX_ATTACHMENT_BYTES, classifyFile, fileRejectionMessage, formatBytes, validateFile,
} from '@/domain/attachment';
import { cn } from '@/lib/cn';
import { FieldMessage } from '../atoms';
import { AttachmentIcon } from './AttachmentIcon';

interface FileDropZoneProps {
  readonly files: readonly File[];
  readonly onChange: (files: File[]) => void;
}

/**
 * Célula: escolher ou arrastar arquivos. Aceita qualquer formato de
 * documento, planilha, PDF, texto ou imagem; recusa executáveis e
 * arquivos acima do limite, explicando o motivo.
 */
export function FileDropZone({ files, onChange }: FileDropZoneProps) {
  const inputId = useId();
  const [dragging, setDragging] = useState(false);
  const [rejections, setRejections] = useState<string[]>([]);

  const add = (incoming: readonly File[]) => {
    const accepted: File[] = [];
    const messages: string[] = [];
    for (const file of incoming) {
      const result = validateFile(file);
      if (result.ok) accepted.push(file); else messages.push(fileRejectionMessage(result.error));
    }
    const room = MAX_ATTACHMENTS_PER_POST - files.length;
    if (accepted.length > room) messages.push(`Cabem até ${MAX_ATTACHMENTS_PER_POST} arquivos por publicação.`);
    setRejections(messages);
    onChange([...files, ...accepted.slice(0, Math.max(0, room))]);
  };

  const onDrop = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setDragging(false);
    add(Array.from(e.dataTransfer.files));
  };

  return (
    <div className="flex flex-col gap-3">
      <label
        htmlFor={inputId}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => { setDragging(false); }}
        onDrop={onDrop}
        className={cn(
          'flex min-h-28 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed px-4 py-5 text-center transition-colors',
          dragging ? 'border-lavanda-500 bg-lavanda-100' : 'border-line bg-surface hover:bg-surface-sunken',
        )}
      >
        <Paperclip aria-hidden size={22} className="text-ink-muted" />
        <span className="font-semibold text-ink">Anexar arquivos</span>
        <span className="text-sm text-ink-muted">
          Toque para escolher ou arraste aqui. PDF, Word, Excel, texto, imagens e outros, até {formatBytes(MAX_ATTACHMENT_BYTES)} cada.
        </span>
        <input
          id={inputId}
          type="file"
          multiple
          className="sr-only"
          onChange={(e) => { add(Array.from(e.currentTarget.files ?? [])); e.currentTarget.value = ''; }}
        />
      </label>

      {rejections.map((m) => <FieldMessage key={m} id={`${inputId}-${m}`} tone="error">{m}</FieldMessage>)}

      {files.length > 0 && (
        <ul className="flex flex-col gap-2" aria-label="Arquivos escolhidos">
          {files.map((f, i) => (
            <li key={`${f.name}-${String(i)}`} className="flex items-center gap-3 rounded-xl border border-line bg-surface px-3 py-2">
              <AttachmentIcon kind={classifyFile(f.name, f.type)} />
              <span className="min-w-0 flex-1 truncate">{f.name}</span>
              <span className="text-sm text-ink-muted">{formatBytes(f.size)}</span>
              <button type="button" aria-label={`Remover ${f.name}`} onClick={() => { onChange(files.filter((_, j) => j !== i)); }}
                className="grid h-10 w-10 place-items-center rounded-full text-ink-muted hover:bg-surface-sunken">
                <X aria-hidden size={18} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
