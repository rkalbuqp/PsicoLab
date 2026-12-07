import { useEffect, useState } from 'react';
import { DEMO_PATIENT_ID, DEMO_PSYCHOLOGIST_ID } from '@/data/memory';
import { useRepositories } from '@/data/context';
import type { ConsentState } from '@/data/repositories';
import { PATIENT_TERM } from '@/domain/consent-texts';
import { buildTimeline, type EvolutionEvent } from '@/domain/evolution';
import { Heading } from '../atoms';
import { PatientConsentSummary } from '../systems/consent/PatientConsentSummary';
import { EvolutionTimeline } from '../systems/EvolutionTimeline';
import { useViewer } from '@/state/viewer';

/** Página da psicóloga: tudo o que o paciente relatou, numa linha do tempo. */
export function EvolutionPage() {
  const repos = useRepositories();
  const [events, setEvents] = useState<EvolutionEvent[] | null>(null);
  const [consentState, setConsentState] = useState<ConsentState | null>(null);
  const { can } = useViewer();
  const canReadConsent = can('ler', { kind: 'termo', part: 'anotacao', owner: { role: 'paciente', id: DEMO_PATIENT_ID } });

  useEffect(() => {
    let active = true;
    void Promise.all([
      repos.messages.list(DEMO_PATIENT_ID, DEMO_PSYCHOLOGIST_ID),
      repos.logs.listAnxietyLogs(DEMO_PATIENT_ID),
      repos.logs.listShutdownLogs(DEMO_PATIENT_ID),
      repos.notes.list(DEMO_PATIENT_ID),
      repos.notebook.listDiary(DEMO_PATIENT_ID),
      repos.consent.state({ audience: 'paciente', id: DEMO_PATIENT_ID }),
    ]).then(([messages, anxietyLogs, shutdownLogs, notes, diary, consent]) => {
      if (!active) return;
      setEvents(buildTimeline({ messages, anxietyLogs, shutdownLogs, notes, diary }));
      setConsentState(consent);
    });
    return () => { active = false; };
  }, [repos]);

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <Heading level={1}>Evolução do paciente</Heading>
      {canReadConsent && consentState !== null && <PatientConsentSummary term={PATIENT_TERM} state={consentState} />}
      {events === null ? <p className="text-ink-muted">Carregando…</p> : <EvolutionTimeline events={events} />}
    </div>
  );
}
