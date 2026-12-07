import { History, ShieldCheck, ShieldOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useRepositories } from '@/data/context';
import type { ConsentState, ConsentSubject } from '@/data/repositories';
import {
  consentDecisionSchema, emptyDecision, optionalClauseIds, RIGHTS_REQUEST_LABELS,
  type ConsentDecision, type ConsentTerm, type RightsRequestKind,
} from '@/domain/consent';
import { TERMS } from '@/domain/consent-texts';
import type { Viewer } from '@/domain/access';
import { useViewer } from '@/state/viewer';
import { Button, CheckboxRow, Heading, Surface, TextArea } from '../atoms';
import { ChoiceGroup, FormField } from '../cells';
import { ConsentPanel, NO_CONSENT_ERRORS, type ConsentErrors } from '../systems/consent/ConsentPanel';
import { ConsentNotesEditor } from '../systems/consent/ConsentNotesEditor';
import { issuesToConsentErrors } from '../systems/consent/errors';
import { TermDocument, TermHeader } from '../systems/consent/TermDocument';

const subjectOf = (viewer: Viewer): ConsentSubject =>
  viewer.role === 'paciente' ? { audience: 'paciente', id: viewer.id } : { audience: 'psicologo', id: viewer.id };

const formatDateTime = (iso: string): string =>
  new Date(iso).toLocaleString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

/**
 * Privacidade: situação do termo, caixas abertas, autorizações opcionais,
 * histórico de aceites, pedidos de titular e revogação.
 */
export function PrivacyPage() {
  const { consent } = useRepositories();
  const { viewer } = useViewer();
  const subject = subjectOf(viewer);
  const term = TERMS[subject.audience];
  const [state, setState] = useState<ConsentState | null>(null);
  const [version, setVersion] = useState(0);
  const reload = () => { setVersion((v) => v + 1); };

  useEffect(() => {
    let active = true;
    void consent.state(subjectOf(viewer)).then((s) => { if (active) setState(s); });
    return () => { active = false; };
  }, [consent, viewer, version]);

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <Heading level={1}>Privacidade e termo</Heading>
      {state === null ? <p className="text-ink-muted">Carregando…</p> : (
        <>
          <StatusCard term={term} state={state} />
          {state.status.kind === 'vigente' ? (
            <>
              <NotesSection key={`notes-${String(version)}`} term={term} initial={state.notes} updatedAt={state.notesUpdatedAt}
                onSave={async (notes) => { await consent.saveNotes(subject, notes); reload(); }} />
              <OptionalSection key={`opt-${String(version)}`} term={term} current={state.status.record.clauses}
                onSave={async (changes) => { await consent.updateOptional(subject, changes); reload(); }} />
              <Surface className="flex flex-col gap-4">
                <TermHeader term={term} />
                <TermDocument term={term} />
              </Surface>
              <RightsSection state={state} onRequest={async (kind, detail) => { await consent.requestRight(subject, kind, detail); reload(); }} />
              <RevokeSection audience={subject.audience} onRevoke={async (reason) => { await consent.revoke(subject, reason); reload(); }} />
            </>
          ) : (
            <AcceptSection key={`accept-${String(version)}`} term={term}
              onAccept={async (decision) => { await consent.accept(subject, decision); reload(); }} />
          )}
          <HistorySection state={state} />
        </>
      )}
    </div>
  );
}

function StatusCard({ term, state }: { readonly term: ConsentTerm; readonly state: ConsentState }) {
  const s = state.status;
  switch (s.kind) {
    case 'vigente':
      return (
        <Surface className="flex items-start gap-3 bg-salvia-100 text-salvia-800">
          <ShieldCheck aria-hidden className="mt-0.5 shrink-0" />
          <div className="flex flex-col gap-1">
            <p className="font-semibold">Termo aceito (versão {s.record.termVersion}).</p>
            <p className="text-sm">Última confirmação em {formatDateTime(s.record.recordedAt)}.
              {s.record.guardianName !== null && ` Aceito pelo(a) responsável legal ${s.record.guardianName}.`}</p>
            <p className="text-sm">Impressão digital do texto aceito: <code className="break-all">{s.record.termHash.slice(0, 16)}…</code></p>
          </div>
        </Surface>
      );
    case 'revogado':
      return (
        <Surface className="flex items-start gap-3 bg-manteiga-100 text-manteiga-800">
          <ShieldOff aria-hidden className="mt-0.5 shrink-0" />
          <div className="flex flex-col gap-1">
            <p className="font-semibold">Consentimento revogado em {formatDateTime(s.revocation.revokedAt)}.</p>
            <p className="text-sm">Novos registros estão pausados. Se quiser voltar a usar o app, aceite o termo de novo abaixo.</p>
          </div>
        </Surface>
      );
    case 'versao_anterior':
      return (
        <Surface className="bg-ceu-100 text-ceu-800">
          <p className="font-semibold">O termo mudou para a versão {term.version}.</p>
          <p className="text-sm">Você aceitou a versão {s.record.termVersion}. Leia a versão nova e confirme para continuar.</p>
        </Surface>
      );
    case 'sem_aceite':
      return (
        <Surface className="bg-ceu-100 text-ceu-800">
          <p className="font-semibold">Ainda não há aceite registrado para esta conta.</p>
          <p className="text-sm">Leia o termo abaixo e confirme para usar o app.</p>
        </Surface>
      );
  }
}

function AcceptSection({ term, onAccept }: { readonly term: ConsentTerm; readonly onAccept: (d: ConsentDecision) => Promise<void> }) {
  const [decision, setDecision] = useState<ConsentDecision>(() => emptyDecision(term));
  const [errors, setErrors] = useState<ConsentErrors>(NO_CONSENT_ERRORS);
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    const parsed = consentDecisionSchema(term).safeParse(decision);
    if (!parsed.success) { setErrors(issuesToConsentErrors(parsed.error.issues)); return; }
    setBusy(true);
    await onAccept(parsed.data);
    setBusy(false);
  };
  return (
    <div className="flex flex-col gap-4">
      <ConsentPanel term={term} value={decision} onChange={setDecision} errors={errors} />
      <Button variant="primary" size="lg" disabled={busy} onClick={() => { void submit(); }}>Confirmar aceite</Button>
    </div>
  );
}

interface NotesSectionProps {
  readonly term: ConsentTerm;
  readonly initial: Readonly<Record<string, string>>;
  readonly updatedAt: string | null;
  readonly onSave: (notes: Record<string, string>) => Promise<void>;
}

function NotesSection({ term, initial, updatedAt, onSave }: NotesSectionProps) {
  const [notes, setNotes] = useState<Record<string, string>>(() => ({ ...initial }));
  const changed = term.noteFields.some((f) => (notes[f.id] ?? '').trim() !== (initial[f.id] ?? ''));
  return (
    <Surface className="flex flex-col gap-4">
      <Heading level={2}>Suas anotações sobre o termo</Heading>
      <ConsentNotesEditor fields={term.noteFields} value={notes} onChange={setNotes} />
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="primary" disabled={!changed} onClick={() => { void onSave(notes); }}>Salvar anotações</Button>
        {updatedAt !== null && <span className="text-sm text-ink-muted">Salvo em {formatDateTime(updatedAt)}.</span>}
      </div>
    </Surface>
  );
}

interface OptionalSectionProps {
  readonly term: ConsentTerm;
  readonly current: Readonly<Record<string, boolean>>;
  readonly onSave: (changes: Record<string, boolean>) => Promise<void>;
}

function OptionalSection({ term, current, onSave }: OptionalSectionProps) {
  const ids = optionalClauseIds(term);
  const [marks, setMarks] = useState<Record<string, boolean>>(() => Object.fromEntries(ids.map((id) => [id, current[id] === true])));
  const changed = ids.some((id) => marks[id] !== (current[id] === true));
  return (
    <Surface className="flex flex-col gap-3">
      <Heading level={2}>Autorizações opcionais</Heading>
      {term.clauses.filter((c) => c.acceptance === 'opcional').map((c) => (
        <CheckboxRow key={c.id} label={c.checkboxLabel ?? c.title} checked={marks[c.id] === true}
          onToggle={() => { setMarks({ ...marks, [c.id]: marks[c.id] !== true }); }} />
      ))}
      <div><Button variant="primary" disabled={!changed} onClick={() => { void onSave(marks); }}>Salvar escolhas</Button></div>
    </Surface>
  );
}

function RightsSection({ state, onRequest }: { readonly state: ConsentState; readonly onRequest: (k: RightsRequestKind, d: string) => Promise<void> }) {
  const [kind, setKind] = useState<RightsRequestKind | undefined>(undefined);
  const [detail, setDetail] = useState('');
  return (
    <Surface className="flex flex-col gap-4">
      <Heading level={2}>Seus direitos sobre os dados</Heading>
      <ChoiceGroup<RightsRequestKind> legend="O que você quer pedir?" value={kind} onChange={setKind}
        options={Object.entries(RIGHTS_REQUEST_LABELS).flatMap(([value, label]) => {
          const k = RIGHTS_KINDS.find((x) => x === value);
          return k === undefined ? [] : [{ value: k, label }];
        })} />
      {kind === 'exclusao_conta' && (
        <p className="rounded-lg bg-manteiga-100 px-3 py-2 text-sm text-manteiga-800">
          A conta e os dados que não fazem parte do prontuário são apagados. O que integra o registro documental do atendimento fica guardado, com acesso restrito, pelo prazo mínimo de 5 anos exigido pelo CFP.
        </p>
      )}
      {kind !== undefined && (
        <>
          <FormField label="Detalhes (opcional)">
            {({ inputId }) => <TextArea id={inputId} rows={3} maxLength={2000} value={detail} onChange={(e) => { setDetail(e.target.value); }} />}
          </FormField>
          <div>
            <Button variant="primary" onClick={() => { void onRequest(kind, detail).then(() => { setKind(undefined); setDetail(''); }); }}>
              Enviar pedido
            </Button>
          </div>
        </>
      )}
      {state.requests.length > 0 && (
        <ul className="flex flex-col gap-1 text-sm text-ink-muted">
          {state.requests.map((r) => (
            <li key={r.id}>{RIGHTS_REQUEST_LABELS[r.kind]}: pedido {r.status} em {formatDateTime(r.requestedAt)}.</li>
          ))}
        </ul>
      )}
    </Surface>
  );
}

const RIGHTS_KINDS: readonly RightsRequestKind[] = ['acesso', 'copia', 'correcao', 'exclusao_conta'];

function RevokeSection({ audience, onRevoke }: { readonly audience: ConsentTerm['audience']; readonly onRevoke: (reason: string) => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  return (
    <Surface className="flex flex-col gap-3">
      <Heading level={2}>Revogar o consentimento</Heading>
      {!open ? (
        <div><Button onClick={() => { setOpen(true); }}>Quero revogar</Button></div>
      ) : (
        <>
          <ul className="flex list-disc flex-col gap-1 pl-5 text-base text-ink">
            {audience === 'paciente' ? (
              <>
                <li>O app para de receber novos registros seus.</li>
                <li>Sua psicóloga deixa de ter acesso pelo app.</li>
                <li>O que já foi registrado e faz parte do prontuário continua guardado pelo prazo legal.</li>
                <li>Você pode aceitar de novo quando quiser.</li>
              </>
            ) : (
              <>
                <li>A conta perde o acesso aos dados dos pacientes.</li>
                <li>Combine a continuidade do atendimento com seus pacientes antes.</li>
                <li>Você pode aceitar de novo quando quiser.</li>
              </>
            )}
          </ul>
          <FormField label="Quer contar o motivo? (opcional)">
            {({ inputId }) => <TextArea id={inputId} rows={3} maxLength={2000} value={reason} onChange={(e) => { setReason(e.target.value); }} />}
          </FormField>
          <div className="flex flex-wrap gap-3">
            <Button className="border-rosa-500 bg-danger-bg text-danger-ink hover:bg-rosa-200" onClick={() => { void onRevoke(reason); }}>
              Confirmar revogação
            </Button>
            <Button variant="ghost" onClick={() => { setOpen(false); }}>Cancelar</Button>
          </div>
        </>
      )}
    </Surface>
  );
}

function HistorySection({ state }: { readonly state: ConsentState }) {
  const events = [
    ...state.history.map((r) => ({ at: r.recordedAt, id: r.id, text: r.kind === 'aceite' ? `Aceite da versão ${r.termVersion}` : 'Alteração das autorizações opcionais' })),
    ...state.revocations.map((v) => ({ at: v.revokedAt, id: v.id, text: 'Revogação do consentimento' })),
  ].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  if (events.length === 0) return null;
  return (
    <Surface className="flex flex-col gap-3">
      <Heading level={2}><span className="inline-flex items-center gap-2"><History aria-hidden size={20} /> Histórico</span></Heading>
      <ol className="flex flex-col gap-1.5 text-sm text-ink">
        {events.map((e) => <li key={e.id}><span className="text-ink-muted">{formatDateTime(e.at)}</span> · {e.text}</li>)}
      </ol>
      <p className="text-xs text-ink-muted">Os registros acima não podem ser alterados nem apagados.</p>
    </Surface>
  );
}
