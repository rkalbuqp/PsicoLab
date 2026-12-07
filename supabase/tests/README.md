# Testes das regras de acesso (RLS)

Rodam num Postgres 15+ local, sem Supabase: `00_stub_supabase.sql` cria só o mínimo de
`auth` e `storage` que as migrações usam.

```bash
createdb psicolab_teste
cat tests/00_stub_supabase.sql migrations/*.sql | psql -v ON_ERROR_STOP=1 psicolab_teste
psql -t psicolab_teste -f tests/10_acesso_caderno.sql   # cada linha mostra o esperado e o obtido
```
