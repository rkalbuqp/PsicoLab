import { Activity, CloudRain, Feather, MessageCircle, NotebookPen } from 'lucide-react';
import { useState } from 'react';
import { DURATION_RANGE_LABEL, type Duration } from '@/domain/duration';
import { filterTimeline, type EvolutionEvent, type EvolutionEventType } from '@/domain/evolution';
import { IMPACT_LABEL, PHYSICAL_LABEL, SENSORY_LABEL } from '@/domain/labels';
import { assertNever } from '@/lib/guards';
import { formatDateTime } from '@/lib/datetime';
import { cn } from '@/lib/cn';
import { Surface, ToggleChip } from '../atoms';

const TYPE_META: Record<EvolutionEventType, { label: string; dot: string }> = {
  mensagem: { label: 'Mensagens', dot: 'bg-ceu-500' },
  registro_ansiedade: { label: 'Ansiedade e pânico', dot: 'bg-pessego-500' },
  registro_shutdown: { label: 'Shutdown e sobrecarga', dot: 'bg-lavanda-500' },
  caderno_diario: { label: 'Diário do caderno', dot: 'bg-salvia-500' },
  anotacao: { label: 'Minhas anotações', dot: 'bg-manteiga-500' },
};
const ALL_TYPES: readonly EvolutionEventType[] = ['registro_ansiedade', 'registro_shutdown', 'caderno_diario', 'mensagem', 'anotacao'];

const durationText = (d: Duration): string =>
  d.kind === 'faixa' ? DURATION_RANGE_LABEL[d.range] : d.kind === 'exata' ? `${d.minutes} min` : 'duração não informada';

/** Sistema: linha do tempo de evolução, com filtro por tipo de evento. */
export function EvolutionTimeline({ events }: { readonly events: readonly EvolutionEvent[] }) {
  const [types, setTypes] = useState<ReadonlySet<EvolutionEventType>>(new Set(ALL_TYPES));
  const visible = filterTimeline(events, { types });
  const toggle = (t: EvolutionEventType) => {
    const next = new Set(types);
    if (next.has(t)) next.delete(t); else next.add(t);
    setTypes(next);
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar eventos">
        {ALL_TYPES.map((t) => <ToggleChip key={t} role="checkbox" label={TYPE_META[t].label} pressed={types.has(t)} onToggle={() => { toggle(t); }} />)}
      </div>
      {visible.length === 0 ? (
        <p className="text-ink-muted">Nenhum evento para mostrar. Os registros compartilhados pelo paciente aparecem aqui.</p>
      ) : (
        <ol className="relative flex flex-col gap-4 border-l-2 border-line pl-6">
          {visible.map((e) => (
            <li key={eventKey(e)} className="relative">
              <span aria-hidden className={cn('absolute -left-[33px] top-6 h-4 w-4 rounded-full border-2 border-canvas', TYPE_META[e.type].dot)} />
              <Surface className="flex flex-col gap-1">
                <time className="text-sm text-ink-muted" dateTime={e.at}>{formatDateTime(e.at)}</time>
                <EventBody event={e} />
              </Surface>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function eventKey(e: EvolutionEvent): string {
  switch (e.type) {
    case 'mensagem': return e.message.id;
    case 'registro_ansiedade': return e.log.id;
    case 'registro_shutdown': return e.log.id;
    case 'caderno_diario': return e.entry.id;
    case 'anotacao': return e.note.id;
    default: return assertNever(e);
  }
}

function EventBody({ event }: { readonly event: EvolutionEvent }) {
  switch (event.type) {
    case 'registro_ansiedade': {
      const { log } = event;
      return (
        <>
          <p className="flex items-center gap-2 font-semibold"><Activity aria-hidden size={18} />
            {log.episodeKind === 'panico' ? 'Crise de pânico' : 'Crise de ansiedade'} · intensidade {log.peakIntensity}/10
          </p>
          <p className="text-ink-muted">{durationText(log.duration)} · {log.symptoms.physical.map((s) => PHYSICAL_LABEL[s]).join(', ') || 'sem sintomas físicos marcados'}</p>
          {log.feltDuring !== undefined && log.feltDuring.length > 0 && <p>“{log.feltDuring}”</p>}
        </>
      );
    }
    case 'registro_shutdown': {
      const { log } = event;
      return (
        <>
          <p className="flex items-center gap-2 font-semibold"><CloudRain aria-hidden size={18} />
            {log.episodeKind === 'shutdown' ? 'Shutdown' : log.episodeKind === 'sobrecarga_sensorial' ? 'Sobrecarga sensorial' : 'Desregulação'} · {IMPACT_LABEL[log.impact]}
          </p>
          <p className="text-ink-muted">
            {durationText(log.duration)} · volta ao habitual: {durationText(log.timeToBaseline)}
            {log.triggers.sensory.length > 0 && ` · gatilhos: ${log.triggers.sensory.map((t) => SENSORY_LABEL[t]).join(', ')}`}
          </p>
        </>
      );
    }
    case 'mensagem':
      return <p className="flex items-center gap-2"><MessageCircle aria-hidden size={18} />{event.message.author === 'paciente' ? 'Paciente' : 'Você'}: {event.message.body}</p>;
    case 'caderno_diario':
      return (
        <>
          <p className="flex items-center gap-2 font-semibold"><Feather aria-hidden size={18} />{event.entry.title.length > 0 ? event.entry.title : 'Relato no diário'}</p>
          <p className="line-clamp-3 whitespace-pre-line text-ink-muted">{event.entry.body}</p>
        </>
      );
    case 'anotacao':
      return <p className="flex items-center gap-2 font-semibold"><NotebookPen aria-hidden size={18} />{event.note.title}</p>;
    default:
      return assertNever(event);
  }
}
