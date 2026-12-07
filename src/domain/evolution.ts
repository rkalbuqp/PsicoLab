import type { AnxietyLog } from './anxiety-log';
import type { ClinicalNote } from './clinical-note';
import type { IsoDateTime } from './ids';
import type { Message } from './message';
import type { DiaryEntry } from './notebook';
import type { ShutdownLog } from './shutdown-log';

/**
 * Item da linha do tempo de evolução. Discriminated union: cada tipo
 * carrega seu próprio payload e o `switch` na UI é verificado por exaustividade.
 */
export type EvolutionEvent =
  | { readonly type: 'mensagem'; readonly at: IsoDateTime; readonly message: Message }
  | { readonly type: 'registro_ansiedade'; readonly at: IsoDateTime; readonly log: AnxietyLog }
  | { readonly type: 'registro_shutdown'; readonly at: IsoDateTime; readonly log: ShutdownLog }
  | { readonly type: 'caderno_diario'; readonly at: IsoDateTime; readonly entry: DiaryEntry }
  | { readonly type: 'anotacao'; readonly at: IsoDateTime; readonly note: ClinicalNote };

export type EvolutionEventType = EvolutionEvent['type'];

export interface EvolutionFilter {
  readonly types: ReadonlySet<EvolutionEventType>;
  readonly from?: IsoDateTime;
  readonly to?: IsoDateTime;
}

export function buildTimeline(input: {
  messages: readonly Message[];
  anxietyLogs: readonly AnxietyLog[];
  shutdownLogs: readonly ShutdownLog[];
  notes: readonly ClinicalNote[];
  diary: readonly DiaryEntry[];
}): EvolutionEvent[] {
  const events: EvolutionEvent[] = [
    ...input.messages.map((message): EvolutionEvent => ({ type: 'mensagem', at: message.sentAt, message })),
    ...input.anxietyLogs.map((log): EvolutionEvent => ({ type: 'registro_ansiedade', at: log.startedAt, log })),
    ...input.shutdownLogs.map((log): EvolutionEvent => ({ type: 'registro_shutdown', at: log.startedAt, log })),
    ...input.diary.map((entry): EvolutionEvent => ({ type: 'caderno_diario', at: entry.createdAt, entry })),
    ...input.notes.map((note): EvolutionEvent => ({ type: 'anotacao', at: note.createdAt, note })),
  ];
  return events.sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
}

export function filterTimeline(events: readonly EvolutionEvent[], filter: EvolutionFilter): EvolutionEvent[] {
  const from = filter.from === undefined ? -Infinity : Date.parse(filter.from);
  const to = filter.to === undefined ? Infinity : Date.parse(filter.to);
  return events.filter((e) => {
    const t = Date.parse(e.at);
    return filter.types.has(e.type) && t >= from && t <= to;
  });
}
