import type { ConsentAudience, ConsentTerm } from './consent';

/**
 * Textos dos termos (versão 1.0.0).
 *
 * ATENÇÃO: texto-base escrito a partir da LGPD (Lei 13.709/2018), do Código de
 * Ética Profissional do Psicólogo (Res. CFP 10/2005) e das Resoluções CFP 9/2024
 * (serviços por meios de tecnologia), 6/2019 e 1/2009 (registro documental).
 * Precisa de revisão jurídica antes do uso com pessoas reais. Os dados do
 * controlador e do encarregado são preenchidos na publicação (PLATFORM).
 *
 * Qualquer mudança de texto exige nova versão: o hash muda e o app pede um
 * novo aceite.
 */
export const PLATFORM = {
  name: 'PsicoLab',
  controller: 'a definir antes da publicação (razão social e CNPJ)',
  dpoContact: 'a definir antes da publicação (e-mail do encarregado de dados)',
} as const;

const EMERGENCY =
  'Em risco imediato, ligue 192 (SAMU) ou 193 (Bombeiros), ou vá ao pronto-socorro ou UPA mais próximo. Para conversar com alguém agora, o CVV atende de graça, 24 horas, pelo 188 ou em cvv.org.br.';

export const PATIENT_TERM: ConsentTerm = {
  audience: 'paciente',
  version: '1.0.0',
  effectiveFrom: '2026-12-07',
  title: 'Termo de consentimento e uso de dados (paciente)',
  reviewStatus: 'rascunho_revisao_juridica',
  summary: [
    'O app ajuda você a registrar como está e a conversar com sua psicóloga entre as sessões. Ele não é um serviço de emergência.',
    'Tudo o que você registra aqui (crises, sobrecargas, diário, mensagens) pode ser lido pela psicóloga com quem você tem vínculo ativo.',
    'As anotações e organizações da psicóloga ficam do lado dela. Você vê o que ela publica no caderno e a conversa.',
    'Você pode rever este termo, mudar as autorizações opcionais, revogar o consentimento e pedir a exclusão da conta quando quiser.',
  ],
  clauses: [
    {
      id: 'natureza_do_servico',
      acceptance: 'destacado',
      title: 'O que o app é, e o que ele não é',
      checkboxLabel: 'Entendi que o app não é serviço de emergência nem substitui o atendimento.',
      paragraphs: [
        `O ${PLATFORM.name} é uma ferramenta de apoio ao acompanhamento psicológico. Ele não faz diagnóstico, não substitui as sessões e não é monitorado 24 horas.`,
        'Mensagens e registros podem ser lidos só depois de algum tempo. Não use o app para pedir ajuda urgente.',
        EMERGENCY,
      ],
      basis: 'Res. CFP 9/2024, arts. 4º, VI, e 5º (situações de urgência e emergência).',
    },
    {
      id: 'dados_sensiveis',
      acceptance: 'destacado',
      title: 'Uso dos seus dados de saúde',
      checkboxLabel: 'Autorizo o uso dos meus dados de saúde para o meu acompanhamento psicológico.',
      paragraphs: [
        'Registros de ansiedade, pânico, shutdown e sobrecarga sensorial, o diário do caderno e as mensagens são dados pessoais sensíveis, porque dizem respeito à sua saúde.',
        'Eles são usados só para o seu acompanhamento: mostrar o histórico a você e à psicóloga vinculada, organizar a linha do tempo da evolução e manter o app funcionando. Não são vendidos, não são usados para publicidade e não são compartilhados com empregadores, planos de saúde ou outras pessoas sem base legal.',
      ],
      basis: 'LGPD, art. 11, I (consentimento específico e destacado para dado sensível).',
    },
    {
      id: 'acesso_da_psicologa',
      acceptance: 'destacado',
      title: 'O que a psicóloga vê, e o que você vê',
      checkboxLabel: 'Entendi que a psicóloga vinculada vê tudo o que eu registro no app.',
      paragraphs: [
        'Enquanto houver vínculo ativo, a psicóloga tem acesso a tudo o que você registra: crises, sobrecargas, diário, mensagens e o que você escrever nas caixas abertas deste termo. Não existe registro escondido dela.',
        'As anotações clínicas, a linha de evolução e os quadros que ela organiza ficam só do lado dela. Pelo app você vê o que ela publica no caderno compartilhado (textos, arquivos e referências) e a conversa.',
        'Isso não tira o seu direito de pedir diretamente à psicóloga acesso às informações do seu prontuário, nos termos das normas do Conselho Federal de Psicologia.',
        'Se o vínculo for encerrado, ela deixa de ver novos registros. Só uma psicóloga com CRP verificado pode ter vínculo com você.',
      ],
      basis: 'LGPD, art. 9º (acesso facilitado à informação sobre o tratamento).',
    },
    {
      id: 'sigilo',
      acceptance: 'geral',
      title: 'Sigilo profissional',
      paragraphs: [
        'A psicóloga segue o Código de Ética Profissional e o dever de sigilo. O app só permite acesso a quem tem vínculo ativo com você, e cada acesso passa por regras de segurança no banco de dados.',
        'O Código de Ética prevê situações excepcionais em que o sigilo pode ser quebrado, como risco grave à vida, sempre buscando o menor prejuízo. Se isso acontecer, a decisão é da psicóloga, não do app.',
      ],
      basis: 'Código de Ética Profissional do Psicólogo (Res. CFP 10/2005), arts. 9º e 10.',
    },
    {
      id: 'seguranca',
      acceptance: 'geral',
      title: 'Segurança e onde os dados ficam',
      paragraphs: [
        'Os dados trafegam criptografados e ficam em servidores no Brasil. Arquivos do caderno ficam em armazenamento privado, aberto só por links temporários.',
        'Nenhum sistema é livre de falhas. Ajuda muito proteger o seu aparelho com senha, não compartilhar a sua conta e sair do app em aparelhos de outras pessoas.',
        'Se houver um incidente de segurança que possa trazer risco ou dano relevante, você e a Autoridade Nacional de Proteção de Dados (ANPD) serão avisados.',
      ],
      basis: 'LGPD, arts. 46 e 48; Res. CFP 9/2024, art. 7º.',
    },
    {
      id: 'guarda_dos_registros',
      acceptance: 'geral',
      title: 'Por quanto tempo os dados são guardados',
      paragraphs: [
        'O que você registra pode fazer parte do registro documental do seu atendimento. Pelas normas do Conselho Federal de Psicologia, a psicóloga precisa guardar esses documentos por pelo menos 5 anos.',
        'Por isso, mesmo depois de revogar o consentimento ou pedir a exclusão da conta, as informações que integram o prontuário podem ser mantidas, com acesso restrito, pelo prazo legal. O restante é apagado.',
      ],
      basis: 'Res. CFP 6/2019, art. 15; Res. CFP 1/2009; LGPD, art. 16, I.',
    },
    {
      id: 'direitos',
      acceptance: 'geral',
      title: 'Seus direitos',
      paragraphs: [
        'Você pode, a qualquer momento: confirmar se tratamos seus dados; acessar e baixar uma cópia; corrigir o que estiver errado; pedir anonimização, bloqueio ou exclusão do que for desnecessário; saber com quem os dados foram compartilhados; e revogar este consentimento.',
        `Pedidos podem ser feitos pela página "Privacidade" do app ou pelo contato do encarregado de dados: ${PLATFORM.dpoContact}. Controlador: ${PLATFORM.controller}.`,
      ],
      basis: 'LGPD, arts. 18 e 41.',
    },
    {
      id: 'revogacao',
      acceptance: 'geral',
      title: 'Revogar o consentimento e excluir a conta',
      paragraphs: [
        'Revogar é gratuito e pode ser feito na página "Privacidade". A partir da revogação, o app para de receber novos registros seus e a psicóloga deixa de ter acesso pelo app. O que foi feito antes continua válido.',
        'Você pode voltar a aceitar o termo depois, se quiser retomar o uso.',
      ],
      basis: 'LGPD, art. 8º, § 5º.',
    },
    {
      id: 'menores',
      acceptance: 'geral',
      title: 'Crianças e adolescentes',
      paragraphs: [
        'Para pessoas com menos de 18 anos, o consentimento é dado por pelo menos um dos pais ou pelo responsável legal, que se identifica no cadastro. O atendimento segue também as normas do CFP para menores de idade.',
      ],
      basis: 'LGPD, art. 14; Estatuto da Criança e do Adolescente.',
    },
    {
      id: 'versoes',
      acceptance: 'geral',
      title: 'Mudanças neste termo',
      paragraphs: [
        'Cada versão deste termo fica registrada. Se o texto mudar, o app mostra a nova versão e pede um novo aceite antes de continuar. Guardamos a data, a versão e uma impressão digital (hash) do texto que você aceitou.',
      ],
    },
    {
      id: 'lembretes',
      acceptance: 'opcional',
      title: 'Lembretes e avisos (opcional)',
      checkboxLabel: 'Quero receber lembretes e avisos de novas publicações no caderno.',
      paragraphs: ['Notificações no aparelho ou por e-mail. Você pode desligar quando quiser, sem perder nada.'],
    },
    {
      id: 'pesquisa_anonimizada',
      acceptance: 'opcional',
      title: 'Melhoria do app com dados anonimizados (opcional)',
      checkboxLabel: 'Autorizo o uso dos meus dados, sem identificação, para melhorar o app.',
      paragraphs: [
        'Estatísticas sem nome, e-mail ou qualquer dado que identifique você, usadas para entender quais recursos ajudam mais. Recusar não muda em nada o seu uso do app.',
      ],
      basis: 'LGPD, arts. 7º, I, e 12.',
    },
  ],
  noteFields: [
    {
      id: 'para_a_psicologa',
      label: 'O que você gostaria que sua psicóloga soubesse',
      hint: 'Combinados, como prefere ser contatado(a), necessidades de acessibilidade, o que costuma ajudar ou atrapalhar. A psicóloga vinculada lê este campo.',
      maxLength: 2000,
      visibility: 'psicologa_vinculada',
    },
    {
      id: 'duvidas_ressalvas',
      label: 'Dúvidas ou ressalvas sobre este termo',
      hint: 'Escreva o que não ficou claro ou com o que não concorda. A psicóloga vinculada também lê este campo, para conversar com você.',
      maxLength: 2000,
      visibility: 'psicologa_vinculada',
    },
  ],
};

export const PSYCHOLOGIST_TERM: ConsentTerm = {
  audience: 'psicologo',
  version: '1.0.0',
  effectiveFrom: '2026-12-07',
  title: 'Termo de uso profissional e tratamento de dados (psicóloga/psicólogo)',
  reviewStatus: 'rascunho_revisao_juridica',
  summary: [
    'Você usa o app como ferramenta do seu trabalho e continua responsável técnica e eticamente pelo atendimento.',
    'Seu CRP precisa estar ativo e é verificado. Sem verificação, você não acessa dados de pacientes.',
    'Com vínculo ativo, você vê tudo o que o paciente registra. Suas anotações, evolução e quadros não aparecem para ele.',
    'Você decide sobre os dados clínicos dos seus pacientes; a plataforma guarda e protege esses dados em seu nome.',
  ],
  clauses: [
    {
      id: 'registro_profissional',
      acceptance: 'destacado',
      title: 'Registro profissional ativo',
      checkboxLabel: 'Declaro que meu CRP está ativo e que as informações do cadastro são verdadeiras.',
      paragraphs: [
        'Você declara ter inscrição ativa no Conselho Regional de Psicologia informado e autoriza a verificação desse registro. Enquanto a verificação estiver pendente, ou se for recusada, a conta não acessa dados de pacientes.',
        'Se o registro for suspenso ou cancelado, avise imediatamente. A conta pode ser bloqueada até a regularização.',
      ],
      basis: 'Res. CFP 9/2024, art. 4º, X (identificação profissional).',
    },
    {
      id: 'responsabilidade_tecnica',
      acceptance: 'destacado',
      title: 'Responsabilidade técnica, ética e urgências',
      checkboxLabel: 'Assumo a responsabilidade técnica pelo atendimento e por encaminhar situações de urgência.',
      paragraphs: [
        'O app não presta atendimento nem toma decisões clínicas. A escolha de métodos, a condução do caso e o cumprimento do Código de Ética e da Res. CFP 9/2024 são de sua responsabilidade.',
        'A conversa e os registros não são monitorados em tempo real. Tenha um plano para urgências e emergências, com atendimento presencial ou encaminhamento à rede de saúde, e combine isso com cada paciente.',
        EMERGENCY,
      ],
      basis: 'Res. CFP 9/2024, arts. 4º, VI, e 5º; Código de Ética (Res. CFP 10/2005).',
    },
    {
      id: 'papel_lgpd_e_sigilo',
      acceptance: 'destacado',
      title: 'Dados dos pacientes: sigilo e finalidade',
      checkboxLabel: 'Comprometo-me a usar os dados dos pacientes só para o atendimento, com sigilo.',
      paragraphs: [
        'Nos dados clínicos dos seus pacientes, você atua como controladora: decide para que eles servem, dentro do atendimento. A plataforma atua como operadora: guarda, protege e mostra os dados conforme as suas ações e as regras de acesso.',
        'Use os dados só para o atendimento. Não copie, exporte ou compartilhe fora das hipóteses do Código de Ética e da lei. A conta é pessoal e intransferível; não compartilhe sua senha.',
        'Com vínculo ativo, você vê tudo o que o paciente registra no app. Suas anotações clínicas, a linha de evolução e os quadros não aparecem para o paciente.',
      ],
      basis: 'LGPD, arts. 5º, VI e VII, 11 e 39; Código de Ética, arts. 9º e 10.',
    },
    {
      id: 'contrato_com_paciente',
      acceptance: 'geral',
      title: 'Combinados com o paciente',
      paragraphs: [
        'Antes de usar o app com um paciente, informe como ele funciona, quem vê o quê e quais recursos protegem o sigilo, e registre esse combinado no contrato de atendimento.',
        'O paciente aceita o termo dele no próprio cadastro. Ele pode revogar a qualquer momento; nesse caso, você deixa de receber novos registros pelo app.',
      ],
      basis: 'Res. CFP 9/2024, art. 7º.',
    },
    {
      id: 'registro_documental',
      acceptance: 'geral',
      title: 'Registro documental e guarda',
      paragraphs: [
        'O app ajuda a organizar informações, mas o prontuário e o registro documental continuam sob sua responsabilidade, inclusive a guarda mínima de 5 anos e o acesso do paciente às informações que lhe dizem respeito.',
        'Ao encerrar a conta ou um vínculo, você pode exportar o que precisar guardar. Informações que integram o prontuário ficam retidas, com acesso restrito, pelo prazo legal.',
      ],
      basis: 'Res. CFP 6/2019, art. 15; Res. CFP 1/2009; Res. CFP 9/2024, art. 5º, § 2º.',
    },
    {
      id: 'conteudo_publicado',
      acceptance: 'geral',
      title: 'O que você publica no caderno',
      paragraphs: [
        'Textos, arquivos e referências publicados no caderno do paciente são de sua responsabilidade. Respeite direitos autorais: prefira materiais próprios, de acesso livre ou citados com a referência.',
        'Não envie arquivos executáveis ou que possam prejudicar o aparelho do paciente; o app bloqueia os formatos mais arriscados.',
      ],
      basis: 'Lei 9.610/1998 (direitos autorais).',
    },
    {
      id: 'seus_dados',
      acceptance: 'geral',
      title: 'Seus próprios dados',
      paragraphs: [
        'Seu nome, e-mail, CRP e UF são usados para criar e verificar a conta e para que os pacientes saibam com quem falam. Você tem os mesmos direitos de qualquer titular: acesso, correção, portabilidade, exclusão e revogação.',
        `Encarregado de dados: ${PLATFORM.dpoContact}. Controlador: ${PLATFORM.controller}.`,
      ],
      basis: 'LGPD, arts. 7º, V, e 18.',
    },
    {
      id: 'revogacao_e_encerramento',
      acceptance: 'geral',
      title: 'Revogação e encerramento da conta',
      paragraphs: [
        'Você pode revogar este termo na página "Privacidade". A partir daí, a conta perde acesso a dados de pacientes. Avise seus pacientes e combine a continuidade do atendimento antes de encerrar.',
      ],
      basis: 'LGPD, art. 8º, § 5º.',
    },
    {
      id: 'versoes',
      acceptance: 'geral',
      title: 'Mudanças neste termo',
      paragraphs: [
        'Cada versão fica registrada com data e impressão digital (hash) do texto. Se o texto mudar, o app pede um novo aceite antes de continuar.',
      ],
    },
    {
      id: 'comunicados',
      acceptance: 'opcional',
      title: 'Comunicados sobre o app (opcional)',
      checkboxLabel: 'Quero receber novidades e convites para testar recursos.',
      paragraphs: ['E-mails ocasionais sobre novos recursos. Você pode cancelar quando quiser.'],
    },
    {
      id: 'pesquisa_anonimizada',
      acceptance: 'opcional',
      title: 'Melhoria do app com dados anonimizados (opcional)',
      checkboxLabel: 'Autorizo o uso de dados de uso, sem identificação, para melhorar o app.',
      paragraphs: ['Estatísticas de uso sem identificação sua ou dos seus pacientes.'],
      basis: 'LGPD, art. 12.',
    },
  ],
  noteFields: [
    {
      id: 'observacoes_profissionais',
      label: 'Observações sobre a sua prática',
      hint: 'Particularidades do seu atendimento, combinados que você costuma fazer, como você lida com urgências. Só você lê este campo.',
      maxLength: 3000,
      visibility: 'somente_eu',
    },
    {
      id: 'duvidas_ressalvas',
      label: 'Dúvidas ou ressalvas sobre este termo',
      hint: 'Anote o que quer esclarecer com a equipe do app. Só você lê este campo.',
      maxLength: 2000,
      visibility: 'somente_eu',
    },
  ],
};

export const TERMS: Readonly<Record<ConsentAudience, ConsentTerm>> = {
  paciente: PATIENT_TERM,
  psicologo: PSYCHOLOGIST_TERM,
};
