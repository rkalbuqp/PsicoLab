import type {
  CognitiveSymptom, CopingStrategy, EmotionalSymptom, PhysicalSymptom, SupportSource,
} from './anxiety-log';
import type { EarlySign, ImpactLevel, LoadTrigger, RecoveryStrategy, SensoryTrigger } from './shutdown-log';

/**
 * Rótulos de interface. `Record<União, string>` garante, em compilação,
 * que toda opção nova do domínio ganhe um texto.
 */
export const PHYSICAL_LABEL: Record<PhysicalSymptom, string> = {
  coracao_acelerado: 'Coração acelerado', falta_de_ar: 'Falta de ar', aperto_no_peito: 'Aperto no peito',
  tremor: 'Tremor', suor: 'Suor', tontura: 'Tontura', nausea: 'Náusea', formigamento: 'Formigamento',
  calor_ou_frio: 'Calor ou frio', tensao_muscular: 'Tensão muscular', boca_seca: 'Boca seca',
};
export const COGNITIVE_LABEL: Record<CognitiveSymptom, string> = {
  pensamentos_acelerados: 'Pensamentos acelerados', medo_de_perder_controle: 'Medo de perder o controle',
  medo_de_morrer: 'Medo de morrer', dificuldade_de_concentrar: 'Difícil me concentrar',
  mente_em_branco: 'Mente em branco', sensacao_de_irrealidade: 'Sensação de irrealidade',
  preocupacao_repetitiva: 'Preocupação que se repete',
};
export const EMOTIONAL_LABEL: Record<EmotionalSymptom, string> = {
  medo: 'Medo', angustia: 'Angústia', irritacao: 'Irritação', tristeza: 'Tristeza',
  vergonha: 'Vergonha', desamparo: 'Desamparo', inquietacao: 'Inquietação',
};
export const COPING_LABEL: Record<CopingStrategy, string> = {
  respiracao_lenta: 'Respiração lenta', aterramento_5_sentidos: 'Atenção aos 5 sentidos',
  agua_gelada: 'Água gelada', sair_do_local: 'Saí do local', movimento: 'Caminhei / me movimentei',
  musica: 'Música', conversar_com_alguem: 'Conversei com alguém', mensagem_para_psicologa: 'Escrevi para a psicóloga',
  medicacao_prescrita: 'Medicação prescrita', esperar_passar: 'Esperei passar',
};
export const SUPPORT_LABEL: Record<SupportSource, string> = {
  sozinho: 'Estava sozinho(a)', familia: 'Família', amigos: 'Amigos', parceiro: 'Parceiro(a)',
  colegas: 'Colegas', servico_de_saude: 'Serviço de saúde',
};
export const SENSORY_LABEL: Record<SensoryTrigger, string> = {
  som: 'Som', luz: 'Luz', textura: 'Textura', toque: 'Toque', cheiro: 'Cheiro',
  temperatura: 'Temperatura', movimento_visual: 'Movimento visual', multidao: 'Multidão',
};
export const LOAD_LABEL: Record<LoadTrigger, string> = {
  interacao_social: 'Interação social', demanda_cognitiva: 'Muita demanda mental',
  mudanca_de_rotina: 'Mudança de rotina', imprevisto: 'Imprevisto', cansaco: 'Cansaço', fome_ou_sede: 'Fome ou sede',
};
export const EARLY_SIGN_LABEL: Record<EarlySign, string> = {
  irritabilidade: 'Irritabilidade', dificuldade_de_falar: 'Dificuldade de falar',
  necessidade_de_isolar: 'Vontade de me isolar', stims_aumentaram: 'Stims aumentaram',
  dor_de_cabeca: 'Dor de cabeça', visao_embaralhada: 'Visão embaralhada', cansaco_subito: 'Cansaço súbito',
  nao_conseguir_decidir: 'Não conseguir decidir',
};
export const RECOVERY_LABEL: Record<RecoveryStrategy, string> = {
  ambiente_escuro: 'Ambiente escuro', silencio_ou_abafador: 'Silêncio ou abafador', peso_ou_pressao: 'Peso ou pressão',
  stimming: 'Stimming', deitar: 'Deitar', agua_ou_comida: 'Água ou comida', objeto_de_conforto: 'Objeto de conforto',
  interesse_especifico: 'Interesse específico', ficar_sozinho: 'Ficar sozinho(a)', presenca_de_alguem: 'Presença de alguém',
};
export const IMPACT_LABEL: Record<ImpactLevel, string> = {
  leve: 'Leve', moderado: 'Moderado', intenso: 'Intenso', incapacitante: 'Não consegui fazer nada',
};

/** Transforma um Record em lista de opções preservando a tipagem literal das chaves. */
export function toOptions<K extends string>(labels: Record<K, string>, order: readonly K[]): ReadonlyArray<{ value: K; label: string }> {
  return order.map((value) => ({ value, label: labels[value] }));
}
