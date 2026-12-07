-- 1) Acesso total da psicóloga vinculada ao que o paciente relata.
--    Sai o "compartilhado" por registro e os escopos por vínculo: com vínculo
--    ativo e CRP verificado, a psicóloga lê tudo o que o paciente registra.
--    O paciente continua sem acesso a anotações, quadros e evolução.

drop policy "ansiedade: psicólogo lê compartilhados" on registros_ansiedade;
drop policy "shutdown: psicólogo lê compartilhados" on registros_shutdown;
drop policy "mensagens: participantes leem" on mensagens;
drop policy "mensagens: psicólogo envia" on mensagens;
drop function tem_vinculo_ativo(uuid, text);
alter table registros_ansiedade drop column compartilhado;
alter table registros_shutdown drop column compartilhado;
alter table vinculos drop column escopos;

-- Verdadeiro só para a psicóloga (CRP verificado) com vínculo ativo com o paciente.
create function vinculo_ativo(p_paciente uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select psicologo_verificado() and exists (
    select 1 from vinculos v
    where v.paciente_id = p_paciente and v.psicologo_id = auth.uid() and v.status = 'ativo'
  );
$$;

create policy "ansiedade: psicóloga vinculada lê tudo" on registros_ansiedade for select
  using (vinculo_ativo(paciente_id));
create policy "shutdown: psicóloga vinculada lê tudo" on registros_shutdown for select
  using (vinculo_ativo(paciente_id));
create policy "mensagens: participantes leem" on mensagens for select
  using (paciente_id = auth.uid() or (psicologo_id = auth.uid() and vinculo_ativo(paciente_id)));
create policy "mensagens: psicóloga envia" on mensagens for insert
  with check (autor = 'psicologo' and psicologo_id = auth.uid() and vinculo_ativo(paciente_id));

-- 2) Caderno compartilhado: diário do paciente + publicações da psicóloga.

create table caderno_entradas (
  id uuid primary key default gen_random_uuid(),
  paciente_id uuid not null references perfis (id) on delete cascade,
  psicologo_id uuid references psicologos (id),
  autor papel not null,
  titulo text not null default '' check (char_length(titulo) <= 160),
  corpo text not null default '' check (char_length(corpo) <= 20000),
  referencias jsonb not null default '[]' check (jsonb_typeof(referencias) = 'array'),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  check (
    (autor = 'paciente' and psicologo_id is null and referencias = '[]' and char_length(corpo) > 0)
    or (autor = 'psicologo' and psicologo_id is not null and char_length(titulo) > 0)
  )
);
create index on caderno_entradas (paciente_id, criado_em desc);

-- Anexos: o arquivo fica no Storage (bucket "caderno"), aqui só os metadados.
create table caderno_anexos (
  id uuid primary key default gen_random_uuid(),
  entrada_id uuid not null references caderno_entradas (id) on delete cascade,
  paciente_id uuid not null references perfis (id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 255),
  mime text not null default '',
  tamanho_bytes bigint not null check (tamanho_bytes > 0 and tamanho_bytes <= 26214400),
  tipo text not null check (tipo in ('imagem','pdf','texto','documento','planilha','apresentacao','audio','video','compactado','outro')),
  caminho text not null unique,
  check (split_part(caminho, '/', 1) = paciente_id::text and split_part(caminho, '/', 2) = entrada_id::text),
  -- Mesma lista de bloqueio do app (src/domain/attachment.ts).
  check (lower(nome) !~ '\.(exe|msi|bat|cmd|com|scr|ps1|vbs|js|mjs|jar|sh|app|dmg|apk|html|htm|hta|lnk|reg|dll)$')
);

alter table caderno_entradas enable row level security;
alter table caderno_anexos enable row level security;

create policy "caderno: paciente e psicóloga vinculada leem" on caderno_entradas for select
  using (paciente_id = auth.uid() or vinculo_ativo(paciente_id));
create policy "caderno: paciente escreve o próprio diário" on caderno_entradas for insert
  with check (autor = 'paciente' and paciente_id = auth.uid());
create policy "caderno: paciente edita o próprio diário" on caderno_entradas for update
  using (autor = 'paciente' and paciente_id = auth.uid())
  with check (autor = 'paciente' and paciente_id = auth.uid());
create policy "caderno: paciente apaga o próprio diário" on caderno_entradas for delete
  using (autor = 'paciente' and paciente_id = auth.uid());
create policy "caderno: psicóloga gerencia as próprias publicações" on caderno_entradas for all
  using (autor = 'psicologo' and psicologo_id = auth.uid() and vinculo_ativo(paciente_id))
  with check (autor = 'psicologo' and psicologo_id = auth.uid() and vinculo_ativo(paciente_id));

create policy "anexos: paciente e psicóloga vinculada leem" on caderno_anexos for select
  using (paciente_id = auth.uid() or vinculo_ativo(paciente_id));
create policy "anexos: só a autora da publicação anexa ou remove" on caderno_anexos for all
  using (exists (select 1 from caderno_entradas e where e.id = entrada_id and e.autor = 'psicologo' and e.psicologo_id = auth.uid())
         and vinculo_ativo(paciente_id))
  with check (exists (select 1 from caderno_entradas e where e.id = entrada_id and e.autor = 'psicologo' and e.psicologo_id = auth.uid())
              and vinculo_ativo(paciente_id));

-- 3) Storage: bucket privado, caminho "<paciente>/<entrada>/<id>-<nome>".
insert into storage.buckets (id, name, public, file_size_limit)
values ('caderno', 'caderno', false, 26214400);

create policy "caderno storage: paciente e psicóloga vinculada leem" on storage.objects for select
  using (bucket_id = 'caderno' and (
    (storage.foldername(name))[1] = auth.uid()::text
    or vinculo_ativo(((storage.foldername(name))[1])::uuid)));
create policy "caderno storage: psicóloga vinculada envia" on storage.objects for insert
  with check (bucket_id = 'caderno' and vinculo_ativo(((storage.foldername(name))[1])::uuid));
create policy "caderno storage: psicóloga vinculada remove" on storage.objects for delete
  using (bucket_id = 'caderno' and vinculo_ativo(((storage.foldername(name))[1])::uuid));
