-- Núcleo do modelo de dados com Row-Level Security.
-- Premissa: Supabase (Postgres 15+), auth.users como fonte de identidade.

create type papel as enum ('paciente', 'psicologo');
create type crp_status as enum ('pendente', 'verificado', 'rejeitado');
create type vinculo_status as enum ('convite_enviado', 'ativo', 'encerrado');

-- Perfil comum. O papel é gravado só pela função de cadastro (service role).
create table perfis (
  id uuid primary key references auth.users (id) on delete cascade,
  papel papel not null,
  nome_exibicao text not null check (char_length(nome_exibicao) between 2 and 80),
  criado_em timestamptz not null default now()
);

-- Dados profissionais: existem somente para psicólogos.
create table psicologos (
  id uuid primary key references perfis (id) on delete cascade,
  uf char(2) not null,
  crp_regiao char(2) not null check (crp_regiao ~ '^(0[1-9]|1[0-9]|2[0-4])$'),
  crp_inscricao text not null check (crp_inscricao ~ '^[1-9][0-9]{2,5}$'),
  crp_status crp_status not null default 'pendente',
  crp_verificado_em timestamptz,
  unique (crp_regiao, crp_inscricao)
);

-- Consistência CRP × UF também no banco (defesa em profundidade).
create table crp_jurisdicao (regiao char(2) not null, uf char(2) not null, primary key (regiao, uf));
insert into crp_jurisdicao values
  ('01','DF'),('02','PE'),('03','BA'),('04','MG'),('05','RJ'),('06','SP'),('07','RS'),('08','PR'),
  ('09','GO'),('10','PA'),('10','AP'),('11','CE'),('12','SC'),('13','PB'),('14','MS'),('15','AL'),
  ('16','ES'),('17','RN'),('18','MT'),('19','SE'),('20','AM'),('20','RR'),('21','PI'),('22','MA'),
  ('23','TO'),('24','AC'),('24','RO');
alter table psicologos add constraint crp_uf_fk foreign key (crp_regiao, uf) references crp_jurisdicao (regiao, uf);

create table vinculos (
  paciente_id uuid not null references perfis (id) on delete cascade,
  psicologo_id uuid not null references psicologos (id) on delete cascade,
  status vinculo_status not null default 'convite_enviado',
  escopos text[] not null default array['mensagens','registros_ansiedade','registros_shutdown'],
  criado_em timestamptz not null default now(),
  primary key (paciente_id, psicologo_id)
);

-- Registros: o payload estruturado é validado no app (Zod) e guardado em jsonb;
-- colunas de busca ficam fora do jsonb para índices e filtros da linha do tempo.
create table registros_ansiedade (
  id uuid primary key default gen_random_uuid(),
  paciente_id uuid not null references perfis (id) on delete cascade,
  tipo text not null check (tipo in ('ansiedade', 'panico')),
  iniciado_em timestamptz not null,
  intensidade smallint not null check (intensidade between 0 and 10),
  compartilhado boolean not null default true,
  dados jsonb not null,
  criado_em timestamptz not null default now()
);

create table registros_shutdown (
  id uuid primary key default gen_random_uuid(),
  paciente_id uuid not null references perfis (id) on delete cascade,
  tipo text not null check (tipo in ('shutdown', 'sobrecarga_sensorial', 'desregulacao')),
  iniciado_em timestamptz not null,
  impacto text not null check (impacto in ('leve', 'moderado', 'intenso', 'incapacitante')),
  compartilhado boolean not null default true,
  dados jsonb not null,
  criado_em timestamptz not null default now()
);

create table mensagens (
  id uuid primary key default gen_random_uuid(),
  paciente_id uuid not null,
  psicologo_id uuid not null,
  autor papel not null,
  corpo text not null check (char_length(corpo) between 1 and 4000),
  anexo jsonb,
  enviada_em timestamptz not null default now(),
  lida_em timestamptz,
  foreign key (paciente_id, psicologo_id) references vinculos (paciente_id, psicologo_id)
);

create table anotacoes_clinicas (
  id uuid primary key default gen_random_uuid(),
  paciente_id uuid not null references perfis (id) on delete cascade,
  autor_id uuid not null references psicologos (id),
  tipo text not null check (tipo in ('sessao', 'evolucao', 'livre')),
  data_sessao date,
  titulo text not null default '',
  blocos jsonb not null default '[]',
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create table quadros (
  id uuid primary key default gen_random_uuid(),
  dono_id uuid not null references psicologos (id) on delete cascade,
  paciente_id uuid references perfis (id) on delete set null,
  titulo text not null,
  snapshot jsonb not null,
  atualizado_em timestamptz not null default now()
);

create index on registros_ansiedade (paciente_id, iniciado_em desc);
create index on registros_shutdown (paciente_id, iniciado_em desc);
create index on mensagens (paciente_id, enviada_em desc);

-- Helpers de autorização (security definer: leem tabelas protegidas por RLS).
create function psicologo_verificado() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from psicologos where id = auth.uid() and crp_status = 'verificado');
$$;

create function tem_vinculo_ativo(p_paciente uuid, p_escopo text) returns boolean
language sql stable security definer set search_path = public as $$
  select psicologo_verificado() and exists (
    select 1 from vinculos v
    where v.paciente_id = p_paciente and v.psicologo_id = auth.uid()
      and v.status = 'ativo' and p_escopo = any (v.escopos)
  );
$$;

alter table perfis enable row level security;
alter table psicologos enable row level security;
alter table vinculos enable row level security;
alter table registros_ansiedade enable row level security;
alter table registros_shutdown enable row level security;
alter table mensagens enable row level security;
alter table anotacoes_clinicas enable row level security;
alter table quadros enable row level security;

create policy "perfil próprio" on perfis for select using (id = auth.uid());
create policy "psicólogo: próprio registro" on psicologos for select using (id = auth.uid());
-- Sem policy de insert/update em perfis/psicologos: só a função de cadastro (service role) escreve,
-- e só ela muda crp_status após a verificação.

create policy "vínculo: as duas pontas leem" on vinculos for select
  using (paciente_id = auth.uid() or psicologo_id = auth.uid());
create policy "vínculo: paciente aceita ou encerra" on vinculos for update
  using (paciente_id = auth.uid()) with check (paciente_id = auth.uid());

create policy "ansiedade: paciente gerencia os seus" on registros_ansiedade for all
  using (paciente_id = auth.uid()) with check (paciente_id = auth.uid());
create policy "ansiedade: psicólogo lê compartilhados" on registros_ansiedade for select
  using (compartilhado and tem_vinculo_ativo(paciente_id, 'registros_ansiedade'));

create policy "shutdown: paciente gerencia os seus" on registros_shutdown for all
  using (paciente_id = auth.uid()) with check (paciente_id = auth.uid());
create policy "shutdown: psicólogo lê compartilhados" on registros_shutdown for select
  using (compartilhado and tem_vinculo_ativo(paciente_id, 'registros_shutdown'));

create policy "mensagens: participantes leem" on mensagens for select
  using (paciente_id = auth.uid() or tem_vinculo_ativo(paciente_id, 'mensagens'));
create policy "mensagens: paciente envia" on mensagens for insert
  with check (autor = 'paciente' and paciente_id = auth.uid());
create policy "mensagens: psicólogo envia" on mensagens for insert
  with check (autor = 'psicologo' and psicologo_id = auth.uid() and tem_vinculo_ativo(paciente_id, 'mensagens'));

-- Anotações clínicas: apenas o autor, nunca o paciente.
create policy "anotações: só o autor" on anotacoes_clinicas for all
  using (autor_id = auth.uid() and psicologo_verificado())
  with check (autor_id = auth.uid() and psicologo_verificado()
              and exists (select 1 from vinculos v where v.paciente_id = anotacoes_clinicas.paciente_id
                          and v.psicologo_id = auth.uid() and v.status = 'ativo'));

-- Quadros: do dono. Quadro sem paciente funciona mesmo antes da verificação do CRP.
create policy "quadros: só o dono" on quadros for all
  using (dono_id = auth.uid()) with check (dono_id = auth.uid() and (paciente_id is null or psicologo_verificado()));
