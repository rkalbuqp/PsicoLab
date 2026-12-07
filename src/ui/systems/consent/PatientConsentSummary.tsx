import type { ConsentState } from '@/data/repositories';
import type { ConsentTerm } from '@/domain/consent';
import { Surface } from '../../atoms';

const STATUS_TEXT: Record<ConsentState['status']['kind'], string> = {
  vigente: 'Termo aceito e vigente.',
  versao_anterior: 'Aceitou uma versão anterior do termo; o app vai pedir o novo aceite.',
  revogado: 'Consentimento revogado. Novos registros estão pausados.',
  sem_aceite: 'Sem aceite registrado.',
};

/**
 * Para a psicóloga vinculada: situação do termo do paciente e o que ele
 * escreveu nas caixas abertas (que o termo diz que ela lê).
 */
export function PatientConsentSummary({ term, state }: { readonly term: ConsentTerm; readonly state: ConsentState }) {
  const filled = term.noteFields.filter((f) => (state.notes[f.id] ?? '').length > 0);
  const tone = state.status.kind === 'vigente' ? 'bg-salvia-100 text-salvia-800' : 'bg-manteiga-100 text-manteiga-800';
  return (
    <Surface className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold text-ink">Termo de consentimento do paciente</h2>
      <p className={`rounded-lg px-3 py-2 text-sm ${tone}`}>{STATUS_TEXT[state.status.kind]}</p>
      {filled.length === 0 ? (
        <p className="text-sm text-ink-muted">O paciente não escreveu nada nas caixas abertas do termo.</p>
      ) : (
        <dl className="flex flex-col gap-3">
          {filled.map((f) => (
            <div key={f.id} className="flex flex-col gap-1">
              <dt className="text-sm font-medium text-ink-muted">{f.label}</dt>
              <dd className="whitespace-pre-line text-base text-ink">{state.notes[f.id]}</dd>
            </div>
          ))}
        </dl>
      )}
    </Surface>
  );
}
