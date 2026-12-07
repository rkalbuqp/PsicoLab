import { useState } from 'react';
import { DEMO_PATIENT_ID } from '@/data/memory';
import { useRepositories } from '@/data/context';
import { ChoiceGroup } from '../cells';
import { AnxietyLogForm } from '../systems/AnxietyLogForm';
import { ShutdownLogForm } from '../systems/ShutdownLogForm';

type LogTab = 'ansiedade' | 'shutdown';

/** Página do paciente: duas abas de registro e confirmação tranquila. */
export function PatientLogPage() {
  const { logs } = useRepositories();
  const [tab, setTab] = useState<LogTab>('ansiedade');
  const [saved, setSaved] = useState(false);

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <ChoiceGroup<LogTab> legend="O que você quer registrar?" value={tab} onChange={(t) => { setTab(t); setSaved(false); }} options={[
        { value: 'ansiedade', label: 'Ansiedade ou pânico' },
        { value: 'shutdown', label: 'Shutdown ou sobrecarga' },
      ]} />
      {saved && (
        <p role="status" className="rounded-2xl bg-success-bg px-5 py-4 text-success-ink">
          Registro salvo. Obrigado por cuidar de você. Pode descansar agora.
        </p>
      )}
      {tab === 'ansiedade'
        ? <AnxietyLogForm onSubmit={async (d) => { await logs.saveAnxietyLog(DEMO_PATIENT_ID, d); setSaved(true); }} />
        : <ShutdownLogForm onSubmit={async (d) => { await logs.saveShutdownLog(DEMO_PATIENT_ID, d); setSaved(true); }} />}
    </div>
  );
}
