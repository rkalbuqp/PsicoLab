import { Download } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatBytes, type Attachment } from '@/domain/attachment';
import { AttachmentIcon, attachmentKindLabel } from './AttachmentIcon';

interface AttachmentCardProps {
  readonly attachment: Attachment;
  /** Resolve uma URL temporária para o arquivo (injetado pela página). */
  readonly resolveUrl: (storageKey: string) => Promise<string | null>;
}

/** Célula: anexo com prévia para imagens e botão de abrir/baixar para o resto. */
export function AttachmentCard({ attachment, resolveUrl }: AttachmentCardProps) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let created: string | null = null;
    void resolveUrl(attachment.storageKey).then((u) => {
      created = u;
      if (active) setUrl(u);
    });
    return () => {
      active = false;
      if (created?.startsWith('blob:') === true) URL.revokeObjectURL(created);
    };
  }, [attachment.storageKey, resolveUrl]);

  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-line bg-surface">
      {attachment.kind === 'imagem' && url !== null && (
        <img src={url} alt={attachment.name} className="max-h-72 w-full bg-surface-sunken object-contain" />
      )}
      <div className="flex items-center gap-3 px-3 py-2">
        <AttachmentIcon kind={attachment.kind} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium text-ink">{attachment.name}</p>
          <p className="text-sm text-ink-muted">{attachmentKindLabel(attachment.kind)} · {formatBytes(attachment.sizeBytes)}</p>
        </div>
        {url === null ? (
          <span className="text-sm text-ink-muted">Carregando…</span>
        ) : (
          <a href={url} download={attachment.name} target="_blank" rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-2 rounded-soft border border-line px-3 text-sm font-medium text-ink hover:bg-surface-sunken">
            <Download aria-hidden size={18} /> Abrir
          </a>
        )}
      </div>
    </div>
  );
}
