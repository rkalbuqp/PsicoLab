# Testes das regras de acesso (RLS)

Rodam num Postgres 15+ local, sem Supabase: `00_stub_supabase.sql` cria só o mínimo de
`auth` e `storage` que as migrações usam.

```bash
createdb psicolab_teste
cat tests/00_stub_supabase.sql migrations/*.sql | psql -v ON_ERROR_STOP=1 psicolab_teste
psql -t psicolab_teste -f tests/10_acesso_caderno.sql   # cada linha mostra o esperado e o obtido
```

`tests/20_termo_consentimento.sql` roda num banco novo (mesmos dois primeiros passos) e cobre o termo:
aceite com hash errado ou sem cláusula destacada, histórico imutável, caixas abertas, revogação
cortando o acesso da psicóloga e novo aceite restabelecendo.

```bash
psql -t psicolab_teste -f tests/20_termo_consentimento.sql
```
