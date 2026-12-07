import type { ConsentDecision, ConsentTerm, Representation } from '@/domain/consent';
import { CheckboxRow, FieldMessage, TextInput } from '../../atoms';
import { ChoiceGroup, FormField } from '../../cells';
import { ClauseText } from './ClauseText';
import { ConsentNotesEditor } from './ConsentNotesEditor';
import { TermDocument, TermHeader, TermSummary } from './TermDocument';

/** Mensagens de erro já achatadas, independentes da biblioteca de formulário. */
export interface ConsentErrors {
  readonly termVersion?: string | undefined;
  readonly generalAccepted?: string | undefined;
  readonly guardianName?: string | undefined;
  readonly clauses: Readonly<Record<string, string>>;
  readonly notes: Readonly<Record<string, string>>;
}

export const NO_CONSENT_ERRORS: ConsentErrors = { clauses: {}, notes: {} };

interface ConsentPanelProps {
  readonly term: ConsentTerm;
  readonly value: ConsentDecision;
  readonly onChange: (next: ConsentDecision) => void;
  readonly errors: ConsentErrors;
}

/**
 * Sistema: leitura e aceite do termo, em blocos curtos.
 * 1. Resumo  2. Autorizações necessárias (texto visível + marcação própria)
 * 3. Texto completo recolhível  4. Opcionais  5. Quem aceita (paciente)
 * 6. Caixas abertas  7. Confirmação final.
 */
export function ConsentPanel({ term, value, onChange, errors }: ConsentPanelProps) {
  const required = term.clauses.filter((c) => c.acceptance === 'destacado');
  const optional = term.clauses.filter((c) => c.acceptance === 'opcional');
  const toggle = (id: string) => { onChange({ ...value, clauses: { ...value.clauses, [id]: value.clauses[id] !== true } }); };

  return (
    <section aria-label="Termo de consentimento" className="flex flex-col gap-6 md:rounded-2xl md:border md:border-line md:bg-surface-sunken md:p-5">
      <TermHeader term={term} />
      <TermSummary term={term} />

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-2 text-base font-semibold text-ink">Autorizações necessárias</legend>
        {required.map((clause) => {
          const error = errors.clauses[clause.id];
          return (
            <div key={clause.id} className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-3 md:p-4">
              <h3 className="font-semibold text-ink">{clause.title}</h3>
              <ClauseText clause={clause} />
              <CheckboxRow label={clause.checkboxLabel ?? 'Li e concordo.'} checked={value.clauses[clause.id] === true}
                onToggle={() => { toggle(clause.id); }} invalid={error !== undefined}
                describedBy={error === undefined ? undefined : `consent-${clause.id}-error`} />
              {error !== undefined && <FieldMessage id={`consent-${clause.id}-error`} tone="error">{error}</FieldMessage>}
            </div>
          );
        })}
      </fieldset>

      <section className="flex flex-col gap-3">
        <h3 className="text-base font-semibold text-ink">Termo completo</h3>
        <p className="text-sm text-ink-muted">Toque em cada item para ler. As autorizações acima também estão aqui.</p>
        <TermDocument term={term} />
      </section>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-base font-semibold text-ink">Opcionais</legend>
        <p className="text-sm text-ink-muted">Recusar não muda nada no seu uso. Dá para mudar depois em Privacidade.</p>
        {optional.map((clause) => (
          <CheckboxRow key={clause.id} label={clause.checkboxLabel ?? clause.title} checked={value.clauses[clause.id] === true}
            onToggle={() => { toggle(clause.id); }} />
        ))}
      </fieldset>

      {term.audience === 'paciente' && (
        <div className="flex flex-col gap-3">
          <ChoiceGroup<Representation> legend="Quem está aceitando este termo?" value={value.representation}
            onChange={(representation) => { onChange({ ...value, representation }); }}
            options={[
              { value: 'proprio', label: 'Eu mesmo(a), com 18 anos ou mais' },
              { value: 'responsavel_legal', label: 'Responsável legal pelo paciente' },
            ]} />
          {value.representation === 'responsavel_legal' && (
            <FormField label="Nome completo do(a) responsável legal" hint="Pai, mãe, tutor(a) ou curador(a) que autoriza o uso." error={errors.guardianName}>
              {({ inputId, describedBy, invalid }) => (
                <TextInput id={inputId} aria-describedby={describedBy} invalid={invalid} autoComplete="name" value={value.guardianName}
                  onChange={(e) => { onChange({ ...value, guardianName: e.target.value }); }} />
              )}
            </FormField>
          )}
        </div>
      )}

      <section className="flex flex-col gap-3">
        <h3 className="text-base font-semibold text-ink">Espaço para suas anotações</h3>
        <ConsentNotesEditor fields={term.noteFields} value={value.notes} errors={errors.notes}
          onChange={(notes) => { onChange({ ...value, notes }); }} />
      </section>

      <div className="flex flex-col gap-2">
        <CheckboxRow label={`Li e aceito o termo completo (versão ${term.version}).`} checked={value.generalAccepted}
          onToggle={() => { onChange({ ...value, generalAccepted: !value.generalAccepted }); }}
          invalid={errors.generalAccepted !== undefined} />
        {errors.generalAccepted !== undefined && <FieldMessage id="consent-general-error" tone="error">{errors.generalAccepted}</FieldMessage>}
        {errors.termVersion !== undefined && <FieldMessage id="consent-version-error" tone="error">{errors.termVersion}</FieldMessage>}
      </div>
    </section>
  );
}
