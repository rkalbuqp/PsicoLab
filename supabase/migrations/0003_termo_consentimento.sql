-- Termo de consentimento versionado (paciente e psicóloga).
--
-- - termos: cada versão publicada, com o conteúdo exato e o hash SHA-256 (o mesmo que o app calcula).
-- - termo_aceites e termo_revogacoes: só acréscimo. Ninguém edita nem apaga, nem o próprio titular:
--   são a prova do consentimento (LGPD art. 8º, § 2º) e sobrevivem à exclusão da conta (sem FK).
-- - termo_anotacoes: caixas abertas, editáveis pelo dono; a psicóloga vinculada lê as do paciente.
-- - solicitacoes_titular: pedidos de acesso, cópia, correção e exclusão (LGPD art. 18).
-- - Sem consentimento vigente, o paciente não grava novos registros e a psicóloga perde o acesso pelo app.
--
-- TEXTO DOS TERMOS: rascunho para revisão jurídica. Ao mudar o texto, gere nova versão com
-- `npx jiti scripts/termos-sql.ts` numa migração nova; não edite as linhas já publicadas.

create table termos (
  publico papel not null,
  versao text not null check (versao ~ '^[0-9]+\.[0-9]+\.[0-9]+$'),
  hash_sha256 char(64) not null unique check (hash_sha256 ~ '^[0-9a-f]{64}$'),
  conteudo jsonb not null,
  vigente_desde date not null,
  primary key (publico, versao)
);

create table termo_aceites (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null,
  publico papel not null,
  tipo text not null check (tipo in ('aceite', 'alteracao_opcionais')),
  versao text not null,
  hash_sha256 char(64) not null,
  clausulas jsonb not null check (jsonb_typeof(clausulas) = 'object'),
  representacao text not null check (representacao in ('proprio', 'responsavel_legal')),
  responsavel_nome text check (char_length(responsavel_nome) between 3 and 160),
  registrado_em timestamptz not null default now(),
  foreign key (publico, versao) references termos (publico, versao),
  check ((representacao = 'responsavel_legal') = (responsavel_nome is not null)),
  check (publico = 'paciente' or representacao = 'proprio')
);
create index on termo_aceites (usuario_id, publico, registrado_em desc);

create table termo_revogacoes (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null,
  publico papel not null,
  motivo text not null default '' check (char_length(motivo) <= 2000),
  revogado_em timestamptz not null default now()
);
create index on termo_revogacoes (usuario_id, publico, revogado_em desc);

create table termo_anotacoes (
  usuario_id uuid not null references perfis (id) on delete cascade,
  publico papel not null,
  campo text not null,
  texto text not null check (char_length(texto) between 1 and 3000),
  atualizado_em timestamptz not null default now(),
  primary key (usuario_id, publico, campo)
);

create table solicitacoes_titular (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null,
  publico papel not null,
  tipo text not null check (tipo in ('acesso', 'copia', 'correcao', 'exclusao_conta')),
  detalhe text not null default '' check (char_length(detalhe) <= 2000),
  status text not null default 'recebido' check (status in ('recebido', 'em_andamento', 'concluido')),
  solicitado_em timestamptz not null default now()
);

-- Versão vigente hoje para um público.
create function termo_vigente(p_publico papel) returns termos
language sql stable security definer set search_path = public as $$
  select * from termos where publico = p_publico and vigente_desde <= current_date
  order by vigente_desde desc, versao desc limit 1;
$$;

-- Verdadeiro se o último aceite é da versão vigente e não houve revogação depois dele.
create function consentimento_vigente(p_usuario uuid, p_publico papel) returns boolean
language sql stable security definer set search_path = public as $$
  with ultimo as (
    select versao, registrado_em from termo_aceites
    where usuario_id = p_usuario and publico = p_publico
    order by registrado_em desc limit 1
  )
  select exists (
    select 1 from ultimo u
    where u.versao = (termo_vigente(p_publico)).versao
      and not exists (select 1 from termo_revogacoes r
                      where r.usuario_id = p_usuario and r.publico = p_publico and r.revogado_em >= u.registrado_em)
  );
$$;

-- Validação do aceite no banco (defesa em profundidade, espelha consentDecisionSchema):
-- hash igual ao da versão publicada, papel do usuário, cláusulas destacadas marcadas,
-- nenhuma cláusula desconhecida, horário do servidor.
create function validar_aceite() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  t termos;
  faltando text;
  desconhecida text;
begin
  select * into t from termos where publico = new.publico and versao = new.versao;
  if t.hash_sha256 is distinct from new.hash_sha256 then
    raise exception 'hash do termo não confere com a versão %', new.versao;
  end if;
  if not exists (select 1 from perfis where id = new.usuario_id and papel = new.publico) then
    raise exception 'o termo aceito não é o do papel do usuário';
  end if;
  select c->>'id' into faltando from jsonb_array_elements(t.conteudo->'clauses') c
  where c->>'acceptance' = 'destacado' and coalesce((new.clausulas->>(c->>'id'))::boolean, false) is not true
  limit 1;
  if faltando is not null then
    raise exception 'cláusula destacada sem aceite: %', faltando;
  end if;
  select k into desconhecida from jsonb_object_keys(new.clausulas) k
  where not exists (select 1 from jsonb_array_elements(t.conteudo->'clauses') c where c->>'id' = k)
  limit 1;
  if desconhecida is not null then
    raise exception 'cláusula desconhecida: %', desconhecida;
  end if;
  if new.tipo = 'alteracao_opcionais' and not consentimento_vigente(new.usuario_id, new.publico) then
    raise exception 'alterar opcionais exige consentimento vigente';
  end if;
  new.registrado_em := now();
  return new;
end;
$$;
create trigger validar_aceite before insert on termo_aceites for each row execute function validar_aceite();

-- Caixas abertas: só campos que o termo vigente define, dentro do limite de cada um.
create function validar_anotacao() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  limite int;
begin
  select (f->>'maxLength')::int into limite
  from jsonb_array_elements((termo_vigente(new.publico)).conteudo->'noteFields') f
  where f->>'id' = new.campo;
  if limite is null then raise exception 'campo de anotação desconhecido: %', new.campo; end if;
  if char_length(new.texto) > limite then raise exception 'anotação acima de % caracteres', limite; end if;
  new.atualizado_em := now();
  return new;
end;
$$;
create trigger validar_anotacao before insert or update on termo_anotacoes for each row execute function validar_anotacao();

-- Histórico imutável, inclusive para quem passar por fora do RLS.
create function impedir_alteracao() returns trigger language plpgsql as $$
begin
  raise exception 'registros de consentimento não podem ser alterados nem apagados';
end;
$$;
create trigger aceites_imutaveis before update or delete on termo_aceites for each row execute function impedir_alteracao();
create trigger revogacoes_imutaveis before update or delete on termo_revogacoes for each row execute function impedir_alteracao();
create trigger termos_imutaveis before update or delete on termos for each row execute function impedir_alteracao();

alter table termos enable row level security;
alter table termo_aceites enable row level security;
alter table termo_revogacoes enable row level security;
alter table termo_anotacoes enable row level security;
alter table solicitacoes_titular enable row level security;

-- O texto dos termos é público (é lido antes do cadastro).
create policy "termos: qualquer pessoa lê" on termos for select using (true);

create policy "aceites: o titular lê e registra" on termo_aceites for select using (usuario_id = auth.uid());
create policy "aceites: o titular registra" on termo_aceites for insert with check (usuario_id = auth.uid());
create policy "aceites: psicóloga vinculada lê o do paciente" on termo_aceites for select
  using (publico = 'paciente' and vinculo_ativo(usuario_id));

create policy "revogações: o titular lê" on termo_revogacoes for select using (usuario_id = auth.uid());
create policy "revogações: o titular revoga" on termo_revogacoes for insert with check (usuario_id = auth.uid());
create policy "revogações: psicóloga vinculada lê a do paciente" on termo_revogacoes for select
  using (publico = 'paciente' and exists (
    select 1 from vinculos v where v.paciente_id = usuario_id and v.psicologo_id = auth.uid() and v.status = 'ativo'));

create policy "anotações do termo: o dono gerencia" on termo_anotacoes for all
  using (usuario_id = auth.uid()) with check (usuario_id = auth.uid());
create policy "anotações do termo: psicóloga vinculada lê as do paciente" on termo_anotacoes for select
  using (publico = 'paciente' and vinculo_ativo(usuario_id));

create policy "solicitações: o titular lê" on solicitacoes_titular for select using (usuario_id = auth.uid());
create policy "solicitações: o titular pede" on solicitacoes_titular for insert
  with check (usuario_id = auth.uid() and status = 'recebido');

-- Vínculo só vale com os dois consentimentos vigentes: revogar corta o acesso pelo app.
create or replace function vinculo_ativo(p_paciente uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select psicologo_verificado()
    and consentimento_vigente(p_paciente, 'paciente')
    and consentimento_vigente(auth.uid(), 'psicologo')
    and exists (
      select 1 from vinculos v
      where v.paciente_id = p_paciente and v.psicologo_id = auth.uid() and v.status = 'ativo'
    );
$$;

-- Sem consentimento vigente do paciente, nada novo entra (policies restritivas somam às existentes).
create policy "ansiedade: exige consentimento" on registros_ansiedade as restrictive for insert
  with check (consentimento_vigente(paciente_id, 'paciente'));
create policy "shutdown: exige consentimento" on registros_shutdown as restrictive for insert
  with check (consentimento_vigente(paciente_id, 'paciente'));
create policy "caderno: exige consentimento" on caderno_entradas as restrictive for insert
  with check (consentimento_vigente(paciente_id, 'paciente'));
create policy "mensagens: exige consentimento" on mensagens as restrictive for insert
  with check (consentimento_vigente(paciente_id, 'paciente'));

-- Versões 1.0.0 (geradas por scripts/termos-sql.ts).
insert into termos (publico, versao, hash_sha256, conteudo, vigente_desde) values ('paciente', '1.0.0', '87d4d78b8c54d8f534600644d4ba55c1b952090b7ab4551957f3363601fde603',
$termo${"audience":"paciente","clauses":[{"acceptance":"destacado","basis":"Res. CFP 9/2024, arts. 4º, VI, e 5º (situações de urgência e emergência).","checkboxLabel":"Entendi que o app não é serviço de emergência nem substitui o atendimento.","id":"natureza_do_servico","paragraphs":["O PsicoLab é uma ferramenta de apoio ao acompanhamento psicológico. Ele não faz diagnóstico, não substitui as sessões e não é monitorado 24 horas.","Mensagens e registros podem ser lidos só depois de algum tempo. Não use o app para pedir ajuda urgente.","Em risco imediato, ligue 192 (SAMU) ou 193 (Bombeiros), ou vá ao pronto-socorro ou UPA mais próximo. Para conversar com alguém agora, o CVV atende de graça, 24 horas, pelo 188 ou em cvv.org.br."],"title":"O que o app é, e o que ele não é"},{"acceptance":"destacado","basis":"LGPD, art. 11, I (consentimento específico e destacado para dado sensível).","checkboxLabel":"Autorizo o uso dos meus dados de saúde para o meu acompanhamento psicológico.","id":"dados_sensiveis","paragraphs":["Registros de ansiedade, pânico, shutdown e sobrecarga sensorial, o diário do caderno e as mensagens são dados pessoais sensíveis, porque dizem respeito à sua saúde.","Eles são usados só para o seu acompanhamento: mostrar o histórico a você e à psicóloga vinculada, organizar a linha do tempo da evolução e manter o app funcionando. Não são vendidos, não são usados para publicidade e não são compartilhados com empregadores, planos de saúde ou outras pessoas sem base legal."],"title":"Uso dos seus dados de saúde"},{"acceptance":"destacado","basis":"LGPD, art. 9º (acesso facilitado à informação sobre o tratamento).","checkboxLabel":"Entendi que a psicóloga vinculada vê tudo o que eu registro no app.","id":"acesso_da_psicologa","paragraphs":["Enquanto houver vínculo ativo, a psicóloga tem acesso a tudo o que você registra: crises, sobrecargas, diário, mensagens e o que você escrever nas caixas abertas deste termo. Não existe registro escondido dela.","As anotações clínicas, a linha de evolução e os quadros que ela organiza ficam só do lado dela. Pelo app você vê o que ela publica no caderno compartilhado (textos, arquivos e referências) e a conversa.","Isso não tira o seu direito de pedir diretamente à psicóloga acesso às informações do seu prontuário, nos termos das normas do Conselho Federal de Psicologia.","Se o vínculo for encerrado, ela deixa de ver novos registros. Só uma psicóloga com CRP verificado pode ter vínculo com você."],"title":"O que a psicóloga vê, e o que você vê"},{"acceptance":"geral","basis":"Código de Ética Profissional do Psicólogo (Res. CFP 10/2005), arts. 9º e 10.","id":"sigilo","paragraphs":["A psicóloga segue o Código de Ética Profissional e o dever de sigilo. O app só permite acesso a quem tem vínculo ativo com você, e cada acesso passa por regras de segurança no banco de dados.","O Código de Ética prevê situações excepcionais em que o sigilo pode ser quebrado, como risco grave à vida, sempre buscando o menor prejuízo. Se isso acontecer, a decisão é da psicóloga, não do app."],"title":"Sigilo profissional"},{"acceptance":"geral","basis":"LGPD, arts. 46 e 48; Res. CFP 9/2024, art. 7º.","id":"seguranca","paragraphs":["Os dados trafegam criptografados e ficam em servidores no Brasil. Arquivos do caderno ficam em armazenamento privado, aberto só por links temporários.","Nenhum sistema é livre de falhas. Ajuda muito proteger o seu aparelho com senha, não compartilhar a sua conta e sair do app em aparelhos de outras pessoas.","Se houver um incidente de segurança que possa trazer risco ou dano relevante, você e a Autoridade Nacional de Proteção de Dados (ANPD) serão avisados."],"title":"Segurança e onde os dados ficam"},{"acceptance":"geral","basis":"Res. CFP 6/2019, art. 15; Res. CFP 1/2009; LGPD, art. 16, I.","id":"guarda_dos_registros","paragraphs":["O que você registra pode fazer parte do registro documental do seu atendimento. Pelas normas do Conselho Federal de Psicologia, a psicóloga precisa guardar esses documentos por pelo menos 5 anos.","Por isso, mesmo depois de revogar o consentimento ou pedir a exclusão da conta, as informações que integram o prontuário podem ser mantidas, com acesso restrito, pelo prazo legal. O restante é apagado."],"title":"Por quanto tempo os dados são guardados"},{"acceptance":"geral","basis":"LGPD, arts. 18 e 41.","id":"direitos","paragraphs":["Você pode, a qualquer momento: confirmar se tratamos seus dados; acessar e baixar uma cópia; corrigir o que estiver errado; pedir anonimização, bloqueio ou exclusão do que for desnecessário; saber com quem os dados foram compartilhados; e revogar este consentimento.","Pedidos podem ser feitos pela página \"Privacidade\" do app ou pelo contato do encarregado de dados: a definir antes da publicação (e-mail do encarregado de dados). Controlador: a definir antes da publicação (razão social e CNPJ)."],"title":"Seus direitos"},{"acceptance":"geral","basis":"LGPD, art. 8º, § 5º.","id":"revogacao","paragraphs":["Revogar é gratuito e pode ser feito na página \"Privacidade\". A partir da revogação, o app para de receber novos registros seus e a psicóloga deixa de ter acesso pelo app. O que foi feito antes continua válido.","Você pode voltar a aceitar o termo depois, se quiser retomar o uso."],"title":"Revogar o consentimento e excluir a conta"},{"acceptance":"geral","basis":"LGPD, art. 14; Estatuto da Criança e do Adolescente.","id":"menores","paragraphs":["Para pessoas com menos de 18 anos, o consentimento é dado por pelo menos um dos pais ou pelo responsável legal, que se identifica no cadastro. O atendimento segue também as normas do CFP para menores de idade."],"title":"Crianças e adolescentes"},{"acceptance":"geral","id":"versoes","paragraphs":["Cada versão deste termo fica registrada. Se o texto mudar, o app mostra a nova versão e pede um novo aceite antes de continuar. Guardamos a data, a versão e uma impressão digital (hash) do texto que você aceitou."],"title":"Mudanças neste termo"},{"acceptance":"opcional","checkboxLabel":"Quero receber lembretes e avisos de novas publicações no caderno.","id":"lembretes","paragraphs":["Notificações no aparelho ou por e-mail. Você pode desligar quando quiser, sem perder nada."],"title":"Lembretes e avisos (opcional)"},{"acceptance":"opcional","basis":"LGPD, arts. 7º, I, e 12.","checkboxLabel":"Autorizo o uso dos meus dados, sem identificação, para melhorar o app.","id":"pesquisa_anonimizada","paragraphs":["Estatísticas sem nome, e-mail ou qualquer dado que identifique você, usadas para entender quais recursos ajudam mais. Recusar não muda em nada o seu uso do app."],"title":"Melhoria do app com dados anonimizados (opcional)"}],"effectiveFrom":"2026-12-07","noteFields":[{"hint":"Combinados, como prefere ser contatado(a), necessidades de acessibilidade, o que costuma ajudar ou atrapalhar. A psicóloga vinculada lê este campo.","id":"para_a_psicologa","label":"O que você gostaria que sua psicóloga soubesse","maxLength":2000,"visibility":"psicologa_vinculada"},{"hint":"Escreva o que não ficou claro ou com o que não concorda. A psicóloga vinculada também lê este campo, para conversar com você.","id":"duvidas_ressalvas","label":"Dúvidas ou ressalvas sobre este termo","maxLength":2000,"visibility":"psicologa_vinculada"}],"reviewStatus":"rascunho_revisao_juridica","summary":["O app ajuda você a registrar como está e a conversar com sua psicóloga entre as sessões. Ele não é um serviço de emergência.","Tudo o que você registra aqui (crises, sobrecargas, diário, mensagens) pode ser lido pela psicóloga com quem você tem vínculo ativo.","As anotações e organizações da psicóloga ficam do lado dela. Você vê o que ela publica no caderno e a conversa.","Você pode rever este termo, mudar as autorizações opcionais, revogar o consentimento e pedir a exclusão da conta quando quiser."],"title":"Termo de consentimento e uso de dados (paciente)","version":"1.0.0"}$termo$::jsonb, '2026-12-07');
insert into termos (publico, versao, hash_sha256, conteudo, vigente_desde) values ('psicologo', '1.0.0', '15da4f791e111d04d9ee0114cb192cab4a62033cf3ce5ff92087fb6169fb7651',
$termo${"audience":"psicologo","clauses":[{"acceptance":"destacado","basis":"Res. CFP 9/2024, art. 4º, X (identificação profissional).","checkboxLabel":"Declaro que meu CRP está ativo e que as informações do cadastro são verdadeiras.","id":"registro_profissional","paragraphs":["Você declara ter inscrição ativa no Conselho Regional de Psicologia informado e autoriza a verificação desse registro. Enquanto a verificação estiver pendente, ou se for recusada, a conta não acessa dados de pacientes.","Se o registro for suspenso ou cancelado, avise imediatamente. A conta pode ser bloqueada até a regularização."],"title":"Registro profissional ativo"},{"acceptance":"destacado","basis":"Res. CFP 9/2024, arts. 4º, VI, e 5º; Código de Ética (Res. CFP 10/2005).","checkboxLabel":"Assumo a responsabilidade técnica pelo atendimento e por encaminhar situações de urgência.","id":"responsabilidade_tecnica","paragraphs":["O app não presta atendimento nem toma decisões clínicas. A escolha de métodos, a condução do caso e o cumprimento do Código de Ética e da Res. CFP 9/2024 são de sua responsabilidade.","A conversa e os registros não são monitorados em tempo real. Tenha um plano para urgências e emergências, com atendimento presencial ou encaminhamento à rede de saúde, e combine isso com cada paciente.","Em risco imediato, ligue 192 (SAMU) ou 193 (Bombeiros), ou vá ao pronto-socorro ou UPA mais próximo. Para conversar com alguém agora, o CVV atende de graça, 24 horas, pelo 188 ou em cvv.org.br."],"title":"Responsabilidade técnica, ética e urgências"},{"acceptance":"destacado","basis":"LGPD, arts. 5º, VI e VII, 11 e 39; Código de Ética, arts. 9º e 10.","checkboxLabel":"Comprometo-me a usar os dados dos pacientes só para o atendimento, com sigilo.","id":"papel_lgpd_e_sigilo","paragraphs":["Nos dados clínicos dos seus pacientes, você atua como controladora: decide para que eles servem, dentro do atendimento. A plataforma atua como operadora: guarda, protege e mostra os dados conforme as suas ações e as regras de acesso.","Use os dados só para o atendimento. Não copie, exporte ou compartilhe fora das hipóteses do Código de Ética e da lei. A conta é pessoal e intransferível; não compartilhe sua senha.","Com vínculo ativo, você vê tudo o que o paciente registra no app. Suas anotações clínicas, a linha de evolução e os quadros não aparecem para o paciente."],"title":"Dados dos pacientes: sigilo e finalidade"},{"acceptance":"geral","basis":"Res. CFP 9/2024, art. 7º.","id":"contrato_com_paciente","paragraphs":["Antes de usar o app com um paciente, informe como ele funciona, quem vê o quê e quais recursos protegem o sigilo, e registre esse combinado no contrato de atendimento.","O paciente aceita o termo dele no próprio cadastro. Ele pode revogar a qualquer momento; nesse caso, você deixa de receber novos registros pelo app."],"title":"Combinados com o paciente"},{"acceptance":"geral","basis":"Res. CFP 6/2019, art. 15; Res. CFP 1/2009; Res. CFP 9/2024, art. 5º, § 2º.","id":"registro_documental","paragraphs":["O app ajuda a organizar informações, mas o prontuário e o registro documental continuam sob sua responsabilidade, inclusive a guarda mínima de 5 anos e o acesso do paciente às informações que lhe dizem respeito.","Ao encerrar a conta ou um vínculo, você pode exportar o que precisar guardar. Informações que integram o prontuário ficam retidas, com acesso restrito, pelo prazo legal."],"title":"Registro documental e guarda"},{"acceptance":"geral","basis":"Lei 9.610/1998 (direitos autorais).","id":"conteudo_publicado","paragraphs":["Textos, arquivos e referências publicados no caderno do paciente são de sua responsabilidade. Respeite direitos autorais: prefira materiais próprios, de acesso livre ou citados com a referência.","Não envie arquivos executáveis ou que possam prejudicar o aparelho do paciente; o app bloqueia os formatos mais arriscados."],"title":"O que você publica no caderno"},{"acceptance":"geral","basis":"LGPD, arts. 7º, V, e 18.","id":"seus_dados","paragraphs":["Seu nome, e-mail, CRP e UF são usados para criar e verificar a conta e para que os pacientes saibam com quem falam. Você tem os mesmos direitos de qualquer titular: acesso, correção, portabilidade, exclusão e revogação.","Encarregado de dados: a definir antes da publicação (e-mail do encarregado de dados). Controlador: a definir antes da publicação (razão social e CNPJ)."],"title":"Seus próprios dados"},{"acceptance":"geral","basis":"LGPD, art. 8º, § 5º.","id":"revogacao_e_encerramento","paragraphs":["Você pode revogar este termo na página \"Privacidade\". A partir daí, a conta perde acesso a dados de pacientes. Avise seus pacientes e combine a continuidade do atendimento antes de encerrar."],"title":"Revogação e encerramento da conta"},{"acceptance":"geral","id":"versoes","paragraphs":["Cada versão fica registrada com data e impressão digital (hash) do texto. Se o texto mudar, o app pede um novo aceite antes de continuar."],"title":"Mudanças neste termo"},{"acceptance":"opcional","checkboxLabel":"Quero receber novidades e convites para testar recursos.","id":"comunicados","paragraphs":["E-mails ocasionais sobre novos recursos. Você pode cancelar quando quiser."],"title":"Comunicados sobre o app (opcional)"},{"acceptance":"opcional","basis":"LGPD, art. 12.","checkboxLabel":"Autorizo o uso de dados de uso, sem identificação, para melhorar o app.","id":"pesquisa_anonimizada","paragraphs":["Estatísticas de uso sem identificação sua ou dos seus pacientes."],"title":"Melhoria do app com dados anonimizados (opcional)"}],"effectiveFrom":"2026-12-07","noteFields":[{"hint":"Particularidades do seu atendimento, combinados que você costuma fazer, como você lida com urgências. Só você lê este campo.","id":"observacoes_profissionais","label":"Observações sobre a sua prática","maxLength":3000,"visibility":"somente_eu"},{"hint":"Anote o que quer esclarecer com a equipe do app. Só você lê este campo.","id":"duvidas_ressalvas","label":"Dúvidas ou ressalvas sobre este termo","maxLength":2000,"visibility":"somente_eu"}],"reviewStatus":"rascunho_revisao_juridica","summary":["Você usa o app como ferramenta do seu trabalho e continua responsável técnica e eticamente pelo atendimento.","Seu CRP precisa estar ativo e é verificado. Sem verificação, você não acessa dados de pacientes.","Com vínculo ativo, você vê tudo o que o paciente registra. Suas anotações, evolução e quadros não aparecem para ele.","Você decide sobre os dados clínicos dos seus pacientes; a plataforma guarda e protege esses dados em seu nome."],"title":"Termo de uso profissional e tratamento de dados (psicóloga/psicólogo)","version":"1.0.0"}$termo$::jsonb, '2026-12-07');
