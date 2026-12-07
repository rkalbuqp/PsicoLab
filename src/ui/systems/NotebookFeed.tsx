import { BookOpen, Feather, Link2 } from 'lucide-react';
import { formatReference, type NotebookEntry } from '@/domain/notebook';
import { formatDateTime } from '@/lib/datetime';
import { cn } from '@/lib/cn';
import { Surface } from '../atoms';
import { AttachmentCard } from '../cells';

interface NotebookFeedProps {
  readonly entries: readonly NotebookEntry[];
  readonly viewerRole: 'paciente' | 'psicologo';
  readonly resolveUrl: (storageKey: string) => Promise<string | null>;
}

/** Sistema: mural do caderno compartilhado, do mais recente ao mais antigo. */
export function NotebookFeed({ entries, viewerRole, resolveUrl }: NotebookFeedProps) {
  if (entries.length === 0) {
    return (
      <p className="rounded-2xl bg-surface-sunken p-5 text-ink-muted">
        {viewerRole === 'paciente'
          ? 'Seu caderno está vazio. Escreva quando quiser: é o seu espaço para relatar o que está vivendo.'
          : 'O caderno deste paciente ainda está vazio. Publique um material ou aguarde o primeiro relato.'}
      </p>
    );
  }
  return (
    <ol className="flex flex-col gap-4" aria-label="Caderno compartilhado">
      {entries.map((e) => (
        <li key={e.id}>
          <Surface className={cn('flex flex-col gap-3', e.author === 'psicologo' ? 'border-lavanda-200 bg-lavanda-100/60' : '')}>
            <header className="flex flex-wrap items-center gap-2 text-sm text-ink-muted">
              {e.author === 'psicologo'
                ? <span className="inline-flex items-center gap-1.5 font-semibold text-lavanda-800"><BookOpen aria-hidden size={16} /> Publicado pela psicóloga</span>
                : <span className="inline-flex items-center gap-1.5 font-semibold text-salvia-800"><Feather aria-hidden size={16} /> {viewerRole === 'paciente' ? 'Meu diário' : 'Diário do paciente'}</span>}
              <span aria-hidden>·</span>
              <time dateTime={e.createdAt}>{formatDateTime(e.createdAt)}</time>
            </header>
            {e.title.length > 0 && <h3 className="text-lg font-semibold text-ink">{e.title}</h3>}
            {e.body.length > 0 && <p className="whitespace-pre-line text-ink">{e.body}</p>}
            {e.author === 'psicologo' && e.attachments.length > 0 && (
              <div className="grid items-start gap-3 md:grid-cols-2">
                {e.attachments.map((a) => <AttachmentCard key={a.id} attachment={a} resolveUrl={resolveUrl} />)}
              </div>
            )}
            {e.author === 'psicologo' && e.references.length > 0 && (
              <section className="flex flex-col gap-2">
                <h4 className="text-sm font-semibold text-ink">Referências</h4>
                <ul className="flex flex-col gap-2">
                  {e.references.map((r, i) => (
                    <li key={`${r.title}-${String(i)}`} className="text-ink">
                      {formatReference(r)}{' '}
                      {r.url.length > 0 && (
                        <a href={r.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-ceu-800 underline underline-offset-2">
                          <Link2 aria-hidden size={14} /> acessar
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </Surface>
        </li>
      ))}
    </ol>
  );
}
