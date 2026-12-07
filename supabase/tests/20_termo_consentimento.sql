-- Cenário: paciente P, psicóloga S (verificada, vinculada) e psicóloga X (verificada, sem vínculo).
-- Rode num banco novo (depois de 00_stub_supabase.sql e das migrações).
\set ON_ERROR_STOP 1
create function pg_temp.tenta(cmd text) returns text language plpgsql as $f$
begin execute cmd; return 'aceito'; exception when others then return 'recusado'; end $f$;
create function pg_temp.aceite(usuario text, pub text, clausulas text) returns text language sql as $f$
  select format('insert into termo_aceites(usuario_id,publico,tipo,versao,hash_sha256,clausulas,representacao) select %L,%L,''aceite'',versao,hash_sha256,%L::jsonb,''proprio'' from termos where publico=%L',
                usuario, pub, clausulas, pub) $f$;

insert into auth.users values ('11111111-1111-4111-8111-111111111111'),('33333333-3333-4333-8333-333333333333'),('44444444-4444-4444-8444-444444444444');
insert into perfis values ('11111111-1111-4111-8111-111111111111','paciente','Pa'),('33333333-3333-4333-8333-333333333333','psicologo','Sa'),('44444444-4444-4444-8444-444444444444','psicologo','Xa');
insert into psicologos(id,uf,crp_regiao,crp_inscricao,crp_status) values ('33333333-3333-4333-8333-333333333333','SP','06','12345','verificado'),('44444444-4444-4444-8444-444444444444','SP','06','54321','verificado');
insert into vinculos values ('11111111-1111-4111-8111-111111111111','33333333-3333-4333-8333-333333333333','ativo');
do $r$ begin create role app_user; exception when duplicate_object then null; end $r$; grant usage on schema public, storage, auth to app_user; grant all on all tables in schema public, storage to app_user; grant execute on all functions in schema public, auth, storage to app_user;
\set P '''11111111-1111-4111-8111-111111111111'''
\set ok_p '''{"natureza_do_servico":true,"dados_sensiveis":true,"acesso_da_psicologa":true,"lembretes":false}'''
\set ok_s '''{"registro_profissional":true,"responsabilidade_tecnica":true,"papel_lgpd_e_sigilo":true}'''
set role app_user;

-- Paciente sem aceite
set request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
select 'sem aceite: paciente grava registro (esperado recusado): ' || pg_temp.tenta($$insert into registros_ansiedade(paciente_id,tipo,iniciado_em,intensidade,dados) values ('11111111-1111-4111-8111-111111111111','panico',now(),7,'{}')$$);
select 'aceite com hash errado (esperado recusado): ' || pg_temp.tenta(replace(pg_temp.aceite('11111111-1111-4111-8111-111111111111','paciente','{"natureza_do_servico":true,"dados_sensiveis":true,"acesso_da_psicologa":true}'), 'versao,hash_sha256,', 'versao,repeat(''0'',64),'));
select 'aceite sem dados sensíveis (esperado recusado): ' || pg_temp.tenta(pg_temp.aceite('11111111-1111-4111-8111-111111111111','paciente','{"natureza_do_servico":true,"acesso_da_psicologa":true}'));
select 'aceite com cláusula inventada (esperado recusado): ' || pg_temp.tenta(pg_temp.aceite('11111111-1111-4111-8111-111111111111','paciente','{"natureza_do_servico":true,"dados_sensiveis":true,"acesso_da_psicologa":true,"inventada":true}'));
select 'paciente aceita termo da psicóloga (esperado recusado): ' || pg_temp.tenta(pg_temp.aceite('11111111-1111-4111-8111-111111111111','psicologo',:ok_s));
select 'aceite em nome de outra pessoa (esperado recusado): ' || pg_temp.tenta(pg_temp.aceite('33333333-3333-4333-8333-333333333333','psicologo',:ok_s));
select 'aceite válido (esperado aceito): ' || pg_temp.tenta(pg_temp.aceite('11111111-1111-4111-8111-111111111111','paciente',:ok_p));
with u as (update termo_aceites set clausulas = '{}' returning 1) select 'paciente altera o aceite (esperado 0): ' || count(*) from u;
with d as (delete from termo_aceites returning 1) select 'paciente apaga o aceite (esperado 0): ' || count(*) from d;
select 'com aceite: paciente grava registro (esperado aceito): ' || pg_temp.tenta($$insert into registros_ansiedade(paciente_id,tipo,iniciado_em,intensidade,dados) values ('11111111-1111-4111-8111-111111111111','panico',now(),7,'{}')$$);
select 'caixa aberta válida (esperado aceito): ' || pg_temp.tenta($$insert into termo_anotacoes(usuario_id,publico,campo,texto) values ('11111111-1111-4111-8111-111111111111','paciente','para_a_psicologa','Prefiro mensagens a ligações.')$$);
select 'caixa aberta inventada (esperado recusado): ' || pg_temp.tenta($$insert into termo_anotacoes(usuario_id,publico,campo,texto) values ('11111111-1111-4111-8111-111111111111','paciente','qualquer','x')$$);
select 'caixa aberta acima do limite (esperado recusado): ' || pg_temp.tenta($$insert into termo_anotacoes(usuario_id,publico,campo,texto) values ('11111111-1111-4111-8111-111111111111','paciente','duvidas_ressalvas',repeat('x',2001))$$);

-- Psicóloga vinculada, ainda sem aceitar o próprio termo
set request.jwt.claim.sub = '33333333-3333-4333-8333-333333333333';
select 'psicóloga sem aceite lê registros (esperado 0): ' || count(*) from registros_ansiedade;
select 'psicóloga aceita o próprio termo (esperado aceito): ' || pg_temp.tenta(pg_temp.aceite('33333333-3333-4333-8333-333333333333','psicologo',:ok_s));
select 'psicóloga lê registros (esperado 1): ' || count(*) from registros_ansiedade;
select 'psicóloga lê o aceite do paciente (esperado 1): ' || count(*) from termo_aceites where publico = 'paciente';
select 'psicóloga lê a caixa aberta do paciente (esperado 1): ' || count(*) from termo_anotacoes where publico = 'paciente';
with u as (update termo_anotacoes set texto = 'editado' where publico = 'paciente' returning 1) select 'psicóloga edita a caixa do paciente (esperado 0): ' || count(*) from u;
select 'psicóloga escreve a própria caixa (esperado aceito): ' || pg_temp.tenta($$insert into termo_anotacoes(usuario_id,publico,campo,texto) values ('33333333-3333-4333-8333-333333333333','psicologo','observacoes_profissionais','Urgências: encaminho ao CAPS.')$$);

-- Psicóloga sem vínculo
set request.jwt.claim.sub = '44444444-4444-4444-8444-444444444444';
select 'sem vínculo lê caixas do paciente (esperado 0): ' || count(*) from termo_anotacoes;
select 'sem vínculo lê aceites do paciente (esperado 0): ' || count(*) from termo_aceites;

-- Paciente não vê nada do termo da psicóloga, e revoga
set request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
select 'paciente lê caixas da psicóloga (esperado 0): ' || count(*) from termo_anotacoes where publico = 'psicologo';
select 'paciente lê aceite da psicóloga (esperado 0): ' || count(*) from termo_aceites where publico = 'psicologo';
select 'paciente revoga (esperado aceito): ' || pg_temp.tenta($$insert into termo_revogacoes(usuario_id,publico,motivo) values ('11111111-1111-4111-8111-111111111111','paciente','pausa')$$);
select 'revogado: paciente grava registro (esperado recusado): ' || pg_temp.tenta($$insert into registros_ansiedade(paciente_id,tipo,iniciado_em,intensidade,dados) values ('11111111-1111-4111-8111-111111111111','panico',now(),5,'{}')$$);
select 'pedido de exclusão da conta (esperado aceito): ' || pg_temp.tenta($$insert into solicitacoes_titular(usuario_id,publico,tipo) values ('11111111-1111-4111-8111-111111111111','paciente','exclusao_conta')$$);
select 'pedido já marcado como concluído (esperado recusado): ' || pg_temp.tenta($$insert into solicitacoes_titular(usuario_id,publico,tipo,status) values ('11111111-1111-4111-8111-111111111111','paciente','acesso','concluido')$$);

set request.jwt.claim.sub = '33333333-3333-4333-8333-333333333333';
select 'após revogação, psicóloga lê registros (esperado 0): ' || count(*) from registros_ansiedade;
select 'após revogação, psicóloga vê a revogação (esperado 1): ' || count(*) from termo_revogacoes;

-- Novo aceite restabelece o acesso
set request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
select pg_sleep(0.01);
select 'paciente aceita de novo (esperado aceito): ' || pg_temp.tenta(pg_temp.aceite('11111111-1111-4111-8111-111111111111','paciente',:ok_p));
set request.jwt.claim.sub = '33333333-3333-4333-8333-333333333333';
select 'após novo aceite, psicóloga lê registros (esperado 1): ' || count(*) from registros_ansiedade;

-- Nem o superusuário apaga o histórico
reset role;
select 'apagar aceite fora do RLS (esperado recusado): ' || pg_temp.tenta($$delete from termo_aceites$$);
select 'editar texto de termo publicado (esperado recusado): ' || pg_temp.tenta($$update termos set conteudo = '{}'$$);
