-- Cenário: paciente P, psicóloga S (verificada e vinculada) e psicóloga X (sem vínculo).
\set ON_ERROR_STOP 1
-- Dados: paciente P, psicóloga S (verificada, vinculada), psicóloga X (sem vínculo)
insert into auth.users values ('11111111-1111-4111-8111-111111111111'),('33333333-3333-4333-8333-333333333333'),('44444444-4444-4444-8444-444444444444');
insert into perfis values ('11111111-1111-4111-8111-111111111111','paciente','Pa'),('33333333-3333-4333-8333-333333333333','psicologo','Sa'),('44444444-4444-4444-8444-444444444444','psicologo','Xa');
insert into psicologos(id,uf,crp_regiao,crp_inscricao,crp_status) values ('33333333-3333-4333-8333-333333333333','SP','06','12345','verificado'),('44444444-4444-4444-8444-444444444444','SP','06','54321','verificado');
-- Consentimentos vigentes (sem eles, a migração 0003 bloqueia registros e corta o vínculo)
insert into termo_aceites(usuario_id,publico,tipo,versao,hash_sha256,clausulas,representacao)
  select u.id, t.publico, 'aceite', t.versao, t.hash_sha256,
         (select jsonb_object_agg(c->>'id', true) from jsonb_array_elements(t.conteudo->'clauses') c where c->>'acceptance' = 'destacado'), 'proprio'
  from (values ('11111111-1111-4111-8111-111111111111'::uuid,'paciente'::papel),('33333333-3333-4333-8333-333333333333','psicologo'),('44444444-4444-4444-8444-444444444444','psicologo')) u(id,papel)
  join termos t on t.publico = u.papel;
insert into vinculos values ('11111111-1111-4111-8111-111111111111','33333333-3333-4333-8333-333333333333','ativo');
insert into registros_ansiedade(paciente_id,tipo,iniciado_em,intensidade,dados) values ('11111111-1111-4111-8111-111111111111','panico',now(),7,'{}');
insert into anotacoes_clinicas(paciente_id,autor_id,tipo,titulo) values ('11111111-1111-4111-8111-111111111111','33333333-3333-4333-8333-333333333333','sessao','privada');
do $r$ begin create role app_user; exception when duplicate_object then null; end $r$; grant usage on schema public, storage, auth to app_user; grant all on all tables in schema public, storage to app_user; grant execute on all functions in schema public, auth, storage to app_user;
set role app_user;
-- Paciente escreve no diário
set request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
insert into caderno_entradas(paciente_id,autor,corpo) values ('11111111-1111-4111-8111-111111111111','paciente','dia difícil');
select 'paciente vê anotações (esperado 0): ' || count(*) from anotacoes_clinicas;
select 'paciente vê quadros (esperado 0): ' || count(*) from quadros;
-- Psicóloga vinculada
set request.jwt.claim.sub = '33333333-3333-4333-8333-333333333333';
select 'psicóloga lê registros (esperado 1): ' || count(*) from registros_ansiedade;
select 'psicóloga lê diário (esperado 1): ' || count(*) from caderno_entradas;
insert into caderno_entradas(id,paciente_id,psicologo_id,autor,titulo) values ('55555555-5555-4555-8555-555555555555','11111111-1111-4111-8111-111111111111','33333333-3333-4333-8333-333333333333','psicologo','Leitura');
insert into caderno_anexos(entrada_id,paciente_id,nome,tamanho_bytes,tipo,caminho) values ('55555555-5555-4555-8555-555555555555','11111111-1111-4111-8111-111111111111','artigo.pdf',1000,'pdf','11111111-1111-4111-8111-111111111111/55555555-5555-4555-8555-555555555555/a-artigo.pdf');
insert into storage.objects(bucket_id,name) values ('caderno','11111111-1111-4111-8111-111111111111/55555555-5555-4555-8555-555555555555/a-artigo.pdf');
with u as (update caderno_entradas set corpo='x' where autor='paciente' returning 1) select 'psicóloga edita diário do paciente (esperado 0): ' || count(*) from u;
-- Paciente vê publicação e anexo
set request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
select 'paciente vê caderno (esperado 2): ' || count(*) from caderno_entradas;
select 'paciente vê anexo no storage (esperado 1): ' || count(*) from storage.objects;
-- Psicóloga sem vínculo
set request.jwt.claim.sub = '44444444-4444-4444-8444-444444444444';
select 'sem vínculo vê registros (esperado 0): ' || count(*) from registros_ansiedade;
select 'sem vínculo vê caderno (esperado 0): ' || count(*) from caderno_entradas;
select 'sem vínculo vê storage (esperado 0): ' || count(*) from storage.objects;
