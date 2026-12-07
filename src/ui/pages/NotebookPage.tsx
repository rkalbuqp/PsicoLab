import { useCallback, useEffect, useState } from 'react';
import { DEMO_PATIENT_ID, DEMO_PSYCHOLOGIST_ID } from '@/data/memory';
import { useRepositories } from '@/data/context';
import type { NotebookEntry } from '@/domain/notebook';
import { useViewer } from '@/state/viewer';
import { Heading, Surface } from '../atoms';
import { DiaryComposer } from '../systems/DiaryComposer';
import { NotebookFeed } from '../systems/NotebookFeed';
import { PublicationComposer } from '../systems/PublicationComposer';

/**
 * Caderno compartilhado. O paciente escreve o diário; a psicóloga publica
 * materiais. O compositor exibido depende do que o papel pode criar.
 */
export function NotebookPage() {
  const { notebook } = useRepositories();
  const { viewer, can } = useViewer();
  const [entries, setEntries] = useState<NotebookEntry[] | null>(null);
  const patientId = DEMO_PATIENT_ID;

  const [version, setVersion] = useState(0);
  const reload = () => { setVersion((v) => v + 1); };
  const resolveUrl = useCallback((key: string) => notebook.attachmentUrl(key), [notebook]);

  useEffect(() => {
    let active = true;
    void notebook.list(patientId).then((list) => { if (active) setEntries(list); });
    return () => { active = false; };
  }, [notebook, patientId, version]);

  const canWriteDiary = can('criar', { kind: 'caderno_diario', patientId });
  const canPublish = can('criar', { kind: 'caderno_publicacao', patientId, psychologistId: DEMO_PSYCHOLOGIST_ID });

  return (
    <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
      <div className="flex flex-col gap-4">
        <Heading level={1}>Caderno compartilhado</Heading>
        <p className="text-ink-muted">
          {viewer.role === 'paciente'
            ? 'Seu diário com a psicóloga. Você escreve o que quiser relatar, e ela pode deixar aqui materiais para você.'
            : 'Diário do paciente e materiais que você compartilha com ele. Só o que você publicar aqui fica visível para o paciente.'}
        </p>
        {canWriteDiary && (
          <Surface><DiaryComposer onSubmit={async (draft) => { await notebook.addDiaryEntry(patientId, draft); reload(); }} /></Surface>
        )}
        {canPublish && (
          <Surface>
            <PublicationComposer onSubmit={async (draft, files) => {
              await notebook.publish({ patientId, psychologistId: DEMO_PSYCHOLOGIST_ID, draft, files });
              reload();
            }} />
          </Surface>
        )}
      </div>
      <section aria-label="Mural" className="flex flex-col gap-4 lg:pt-14">
        {entries === null
          ? <p className="text-ink-muted">Carregando…</p>
          : <NotebookFeed entries={entries} viewerRole={viewer.role} resolveUrl={resolveUrl} />}
      </section>
    </div>
  );
}
