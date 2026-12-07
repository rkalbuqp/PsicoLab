import { describe, expect, it } from 'vitest';
import { can, type Resource, type Viewer } from '../access';
import { PatientIdSchema, PsychologistIdSchema } from '../ids';

const patient = PatientIdSchema.parse('11111111-1111-4111-8111-111111111111');
const otherPatient = PatientIdSchema.parse('22222222-2222-4222-8222-222222222222');
const psy = PsychologistIdSchema.parse('33333333-3333-4333-8333-333333333333');
const otherPsy = PsychologistIdSchema.parse('44444444-4444-4444-8444-444444444444');

const linked = (p: string, s: string) => p === patient && s === psy;
const asPatient: Viewer = { role: 'paciente', id: patient };
const asPsy: Viewer = { role: 'psicologo', id: psy, crpStatus: 'verificado' };
const asPendingPsy: Viewer = { role: 'psicologo', id: psy, crpStatus: 'pendente' };
const asOtherPsy: Viewer = { role: 'psicologo', id: otherPsy, crpStatus: 'verificado' };

const r = {
  registro: { kind: 'registro', patientId: patient },
  diario: { kind: 'caderno_diario', patientId: patient },
  publicacao: { kind: 'caderno_publicacao', patientId: patient, psychologistId: psy },
  anotacao: { kind: 'anotacao_clinica', patientId: patient, authorId: psy },
  quadro: { kind: 'quadro', ownerId: psy },
  evolucao: { kind: 'evolucao', patientId: patient },
  msgPaciente: { kind: 'mensagem', patientId: patient, psychologistId: psy, author: 'paciente' },
  msgPsy: { kind: 'mensagem', patientId: patient, psychologistId: psy, author: 'psicologo' },
} satisfies Record<string, Resource>;

describe('psicóloga vinculada: acesso total ao que o paciente relata', () => {
  it.each([r.registro, r.diario, r.evolucao, r.msgPaciente])('lê %o', (res) => {
    expect(can(asPsy, 'ler', res, linked)).toBe(true);
  });
  it('não edita nem apaga o relato do paciente', () => {
    expect(can(asPsy, 'editar', r.diario, linked)).toBe(false);
    expect(can(asPsy, 'apagar', r.registro, linked)).toBe(false);
  });
  it('publica no caderno e escreve anotações', () => {
    expect(can(asPsy, 'criar', r.publicacao, linked)).toBe(true);
    expect(can(asPsy, 'criar', r.anotacao, linked)).toBe(true);
  });
  it('sem vínculo ou com CRP pendente não vê nada do paciente', () => {
    expect(can(asOtherPsy, 'ler', r.registro, linked)).toBe(false);
    expect(can(asPendingPsy, 'ler', r.registro, linked)).toBe(false);
    expect(can(asPendingPsy, 'ler', r.quadro, linked)).toBe(true);
  });
});

describe('paciente: nada do lado da psicóloga, exceto caderno e conversa', () => {
  it.each([r.anotacao, r.quadro, r.evolucao])('não lê %o', (res) => {
    expect(can(asPatient, 'ler', res, linked)).toBe(false);
  });
  it('lê as publicações do caderno, sem editar', () => {
    expect(can(asPatient, 'ler', r.publicacao, linked)).toBe(true);
    expect(can(asPatient, 'editar', r.publicacao, linked)).toBe(false);
    expect(can(asPatient, 'criar', r.publicacao, linked)).toBe(false);
  });
  it('escreve no próprio diário e lê a conversa', () => {
    expect(can(asPatient, 'criar', r.diario, linked)).toBe(true);
    expect(can(asPatient, 'ler', r.msgPsy, linked)).toBe(true);
    expect(can(asPatient, 'criar', r.msgPsy, linked)).toBe(false);
  });
  it('não lê o caderno de outro paciente', () => {
    expect(can(asPatient, 'ler', { kind: 'caderno_diario', patientId: otherPatient }, linked)).toBe(false);
  });
});

describe('termo de consentimento', () => {
  const ownerP = { role: 'paciente', id: patient } as const;
  const ownerS = { role: 'psicologo', id: psy } as const;
  const notaP: Resource = { kind: 'termo', part: 'anotacao', owner: ownerP };
  const aceiteP: Resource = { kind: 'termo', part: 'aceite', owner: ownerP };
  const notaS: Resource = { kind: 'termo', part: 'anotacao', owner: ownerS };
  const aceiteS: Resource = { kind: 'termo', part: 'aceite', owner: ownerS };

  it('paciente edita as próprias caixas abertas e nunca altera um aceite', () => {
    expect(can(asPatient, 'editar', notaP, linked)).toBe(true);
    expect(can(asPatient, 'criar', aceiteP, linked)).toBe(true);
    expect(can(asPatient, 'editar', aceiteP, linked)).toBe(false);
    expect(can(asPatient, 'apagar', aceiteP, linked)).toBe(false);
  });
  it('paciente não vê o termo nem as anotações da psicóloga', () => {
    expect(can(asPatient, 'ler', notaS, linked)).toBe(false);
    expect(can(asPatient, 'ler', aceiteS, linked)).toBe(false);
  });
  it('psicóloga vinculada lê o aceite e as anotações do paciente, sem editar', () => {
    expect(can(asPsy, 'ler', notaP, linked)).toBe(true);
    expect(can(asPsy, 'ler', aceiteP, linked)).toBe(true);
    expect(can(asPsy, 'editar', notaP, linked)).toBe(false);
  });
  it('psicóloga sem vínculo ou sem CRP verificado não lê o termo do paciente', () => {
    expect(can(asOtherPsy, 'ler', notaP, linked)).toBe(false);
    expect(can(asPendingPsy, 'ler', notaP, linked)).toBe(false);
  });
  it('psicóloga com CRP pendente já cuida do próprio termo', () => {
    expect(can(asPendingPsy, 'editar', notaS, linked)).toBe(true);
    expect(can(asOtherPsy, 'ler', notaS, linked)).toBe(false);
  });
});
