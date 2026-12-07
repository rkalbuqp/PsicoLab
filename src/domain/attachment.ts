import { z } from 'zod';
import { err, ok, type Result } from '@/lib/result';

/**
 * Anexos do caderno compartilhado. Aceita texto, Word, Excel, PDF,
 * apresentações, imagens, áudio, vídeo e outros formatos de documento.
 * Recusa apenas executáveis e scripts, por segurança do paciente.
 */
export const ATTACHMENT_KINDS = ['imagem', 'pdf', 'texto', 'documento', 'planilha', 'apresentacao', 'audio', 'video', 'compactado', 'outro'] as const;
export type AttachmentKind = (typeof ATTACHMENT_KINDS)[number];

export const MAX_ATTACHMENT_BYTES = 25 * 1024 * 1024;
export const MAX_ATTACHMENTS_PER_POST = 10;

const EXTENSION_KIND: Readonly<Record<string, AttachmentKind>> = {
  png: 'imagem', jpg: 'imagem', jpeg: 'imagem', gif: 'imagem', webp: 'imagem', heic: 'imagem', heif: 'imagem', bmp: 'imagem', svg: 'imagem', avif: 'imagem',
  pdf: 'pdf',
  txt: 'texto', md: 'texto', rtf: 'texto', csv: 'planilha',
  doc: 'documento', docx: 'documento', odt: 'documento', pages: 'documento', epub: 'documento',
  xls: 'planilha', xlsx: 'planilha', ods: 'planilha', numbers: 'planilha',
  ppt: 'apresentacao', pptx: 'apresentacao', odp: 'apresentacao', key: 'apresentacao',
  mp3: 'audio', m4a: 'audio', wav: 'audio', ogg: 'audio',
  mp4: 'video', mov: 'video', webm: 'video',
  zip: 'compactado',
};

/** Extensões recusadas: podem executar código no aparelho de quem abre. */
const BLOCKED_EXTENSIONS: ReadonlySet<string> = new Set([
  'exe', 'msi', 'bat', 'cmd', 'com', 'scr', 'ps1', 'vbs', 'js', 'mjs', 'jar', 'sh', 'app', 'dmg', 'apk', 'html', 'htm', 'hta', 'lnk', 'reg', 'dll',
]);

export function extensionOf(fileName: string): string {
  const dot = fileName.lastIndexOf('.');
  return dot <= 0 ? '' : fileName.slice(dot + 1).toLowerCase();
}

export function classifyFile(fileName: string, mimeType: string): AttachmentKind {
  const byExtension = EXTENSION_KIND[extensionOf(fileName)];
  if (byExtension !== undefined) return byExtension;
  if (mimeType.startsWith('image/')) return 'imagem';
  if (mimeType.startsWith('text/')) return 'texto';
  if (mimeType.startsWith('audio/')) return 'audio';
  if (mimeType.startsWith('video/')) return 'video';
  return 'outro';
}

export type FileRejection =
  | { readonly kind: 'vazio'; readonly name: string }
  | { readonly kind: 'grande_demais'; readonly name: string; readonly sizeBytes: number }
  | { readonly kind: 'tipo_bloqueado'; readonly name: string; readonly extension: string };

/** Só o que importa de um File, para validar sem depender do DOM. */
export interface FileFacts {
  readonly name: string;
  readonly size: number;
  readonly type: string;
}

export function validateFile(file: FileFacts): Result<AttachmentKind, FileRejection> {
  if (file.size === 0) return err({ kind: 'vazio', name: file.name });
  if (file.size > MAX_ATTACHMENT_BYTES) return err({ kind: 'grande_demais', name: file.name, sizeBytes: file.size });
  const extension = extensionOf(file.name);
  if (BLOCKED_EXTENSIONS.has(extension)) return err({ kind: 'tipo_bloqueado', name: file.name, extension });
  return ok(classifyFile(file.name, file.type));
}

export function fileRejectionMessage(r: FileRejection): string {
  switch (r.kind) {
    case 'vazio':
      return `${r.name} está vazio.`;
    case 'grande_demais':
      return `${r.name} tem ${formatBytes(r.sizeBytes)}. O limite é ${formatBytes(MAX_ATTACHMENT_BYTES)} por arquivo.`;
    case 'tipo_bloqueado':
      return `Arquivos .${r.extension} não são aceitos, porque podem executar programas no aparelho do paciente.`;
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
}

export const AttachmentSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(255),
  mimeType: z.string().max(255),
  sizeBytes: z.number().int().positive().max(MAX_ATTACHMENT_BYTES),
  kind: z.enum(ATTACHMENT_KINDS),
  /** Caminho no armazenamento: "<paciente>/<entrada>/<id>-<nome>". */
  storageKey: z.string().min(1),
});
export type Attachment = z.infer<typeof AttachmentSchema>;
