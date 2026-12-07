import { File, FileArchive, FileAudio, FileImage, FileSpreadsheet, FileText, FileVideo, Presentation, type LucideIcon } from 'lucide-react';
import type { AttachmentKind } from '@/domain/attachment';

const ICON: Record<AttachmentKind, { icon: LucideIcon; tone: string; label: string }> = {
  imagem: { icon: FileImage, tone: 'text-ceu-800 bg-ceu-100', label: 'Imagem' },
  pdf: { icon: FileText, tone: 'text-rosa-800 bg-rosa-100', label: 'PDF' },
  texto: { icon: FileText, tone: 'text-ink-muted bg-surface-sunken', label: 'Texto' },
  documento: { icon: FileText, tone: 'text-lavanda-800 bg-lavanda-100', label: 'Documento' },
  planilha: { icon: FileSpreadsheet, tone: 'text-salvia-800 bg-salvia-100', label: 'Planilha' },
  apresentacao: { icon: Presentation, tone: 'text-pessego-800 bg-pessego-100', label: 'Apresentação' },
  audio: { icon: FileAudio, tone: 'text-manteiga-800 bg-manteiga-100', label: 'Áudio' },
  video: { icon: FileVideo, tone: 'text-manteiga-800 bg-manteiga-100', label: 'Vídeo' },
  compactado: { icon: FileArchive, tone: 'text-ink-muted bg-surface-sunken', label: 'Arquivo compactado' },
  outro: { icon: File, tone: 'text-ink-muted bg-surface-sunken', label: 'Arquivo' },
};

export const attachmentKindLabel = (kind: AttachmentKind): string => ICON[kind].label;

/** Célula: ícone em pastilha colorida por tipo de arquivo. */
export function AttachmentIcon({ kind }: { readonly kind: AttachmentKind }) {
  const { icon: Icon, tone } = ICON[kind];
  return (
    <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${tone}`}>
      <Icon aria-hidden size={20} />
    </span>
  );
}
