import type { CrpVerificationStatus } from './crp';
import type { PatientId, PsychologistId } from './ids';

/**
 * Política de acesso do app, espelho das policies de RLS do banco
 * (supabase/migrations). O banco é quem garante; esta função existe para
 * a interface nunca oferecer o que o banco recusaria, e para ser testada.
 *
 * Regras (pedido da Kassia):
 * - A psicóloga vinculada tem acesso total ao que o paciente relata.
 * - O paciente não acessa nada que a psicóloga faz ou organiza do lado dela
 *   (anotações, quadros, evolução), exceto o que ela publica no caderno
 *   compartilhado e as mensagens da conversa.
 */
export type Viewer =
  | { readonly role: 'paciente'; readonly id: PatientId }
  | { readonly role: 'psicologo'; readonly id: PsychologistId; readonly crpStatus: CrpVerificationStatus };

export type Action = 'ler' | 'criar' | 'editar' | 'apagar';

export type Resource =
  /** Registros de ansiedade/pânico e de shutdown/sobrecarga. */
  | { readonly kind: 'registro'; readonly patientId: PatientId }
  | { readonly kind: 'mensagem'; readonly patientId: PatientId; readonly psychologistId: PsychologistId; readonly author: 'paciente' | 'psicologo' }
  | { readonly kind: 'caderno_diario'; readonly patientId: PatientId }
  | { readonly kind: 'caderno_publicacao'; readonly patientId: PatientId; readonly psychologistId: PsychologistId }
  | { readonly kind: 'anotacao_clinica'; readonly patientId: PatientId; readonly authorId: PsychologistId }
  | { readonly kind: 'quadro'; readonly ownerId: PsychologistId }
  | { readonly kind: 'evolucao'; readonly patientId: PatientId }
  /**
   * Termo de consentimento de alguém: o aceite (imutável) ou as caixas abertas.
   * A psicóloga vinculada lê o aceite e as anotações do paciente; ninguém lê as dela.
   */
  | { readonly kind: 'termo'; readonly part: 'aceite' | 'anotacao'; readonly owner: TermOwner };

export type TermOwner =
  | { readonly role: 'paciente'; readonly id: PatientId }
  | { readonly role: 'psicologo'; readonly id: PsychologistId };

/** Aceite é só leitura e criação (histórico imutável); anotações o dono edita à vontade. */
const ownTermAllows = (part: 'aceite' | 'anotacao', action: Action): boolean =>
  part === 'anotacao' || action === 'ler' || action === 'criar';

/** Consulta de vínculo ativo, injetada (vem do banco ou do repositório). */
export type ActiveLinkLookup = (patientId: PatientId, psychologistId: PsychologistId) => boolean;

export function can(viewer: Viewer, action: Action, resource: Resource, isLinked: ActiveLinkLookup): boolean {
  return viewer.role === 'paciente' ? patientCan(viewer.id, action, resource) : psychologistCan(viewer, action, resource, isLinked);
}

function patientCan(me: PatientId, action: Action, r: Resource): boolean {
  switch (r.kind) {
    case 'registro':
    case 'caderno_diario':
      return r.patientId === me;
    case 'mensagem':
      // Lê a conversa inteira; só cria e apaga as próprias mensagens.
      return r.patientId === me && (action === 'ler' || r.author === 'paciente');
    case 'caderno_publicacao':
      return r.patientId === me && action === 'ler';
    case 'termo':
      return r.owner.role === 'paciente' && r.owner.id === me && ownTermAllows(r.part, action);
    case 'anotacao_clinica':
    case 'quadro':
    case 'evolucao':
      return false;
  }
}

function psychologistCan(
  me: Extract<Viewer, { role: 'psicologo' }>,
  action: Action,
  r: Resource,
  isLinked: ActiveLinkLookup,
): boolean {
  // Quadros sem paciente e o próprio termo funcionam antes da verificação do CRP.
  if (r.kind === 'quadro') return r.ownerId === me.id;
  if (r.kind === 'termo' && r.owner.role === 'psicologo') return r.owner.id === me.id && ownTermAllows(r.part, action);
  if (me.crpStatus !== 'verificado') return false;

  switch (r.kind) {
    case 'registro':
    case 'caderno_diario':
    case 'evolucao':
      // Acesso total de leitura ao que o paciente relata; nunca edita o relato dele.
      return action === 'ler' && isLinked(r.patientId, me.id);
    case 'mensagem':
      return r.psychologistId === me.id && isLinked(r.patientId, me.id) && (action === 'ler' || r.author === 'psicologo');
    case 'caderno_publicacao':
      return r.psychologistId === me.id && isLinked(r.patientId, me.id);
    case 'anotacao_clinica':
      return r.authorId === me.id && isLinked(r.patientId, me.id);
    case 'termo':
      // Termo do paciente: a psicóloga vinculada só lê.
      return r.owner.role === 'paciente' && action === 'ler' && isLinked(r.owner.id, me.id);
  }
}
