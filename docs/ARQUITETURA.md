# Arquitetura

## Premissas

- **Um só código para celular, tablet e PC:** aplicação web responsiva (PWA) em React + TypeScript estrito. As versões de loja (iOS/Android) saem do mesmo código com Capacitor.
- **Por que não Expo/React Native:** o quadro de esquemas depende de um canvas com pan/zoom, caixas redimensionáveis e setas. A biblioteca madura para isso (React Flow) roda no DOM; no React Native ela viraria WebView ou reimplementação.
- **Backend planejado: Supabase** (Postgres com Row-Level Security, Auth, Realtime para o chat, Edge Functions para o cadastro e o CRP), na região São Paulo por se tratar de dado sensível de saúde (LGPD).
- O núcleo atual roda sem servidor, com repositórios em memória atrás de interfaces tipadas. Trocar para Supabase muda a implementação, não as telas.

## Camadas

```mermaid
flowchart TD
  C1[Celular: toque] --> UI
  C2[Tablet: toque + canvas] --> UI
  C3[PC: canvas estilo Miro] --> UI
  UI["Interface: React + Tailwind, Atomic Design<br/>Átomos → Células → Sistemas → Templates → Páginas"] --> ST[Estado: Zustand e React Hook Form]
  UI --> DOM[Domínio: tipos e schemas Zod]
  ST --> DATA[Dados: repositórios tipados]
  DOM --> DATA
  DATA --> SB
  subgraph SB[Supabase, região São Paulo]
    AUTH[Auth]
    PG[Postgres + RLS]
    RT[Realtime]
    FN[Edge Functions]
  end
```

1. **Domínio** (`src/domain`): tipos e schemas Zod, sem React. Fonte única da verdade.
2. **Dados** (`src/data`): contratos de repositório e implementações. Tudo que entra de fora chega como `unknown` e passa por `safeParse`.
3. **Estado** (`src/state`): Zustand para o quadro; React Hook Form para formulários.
4. **Apresentação** (`src/ui`): Atomic Design. Cada nível só importa dos níveis abaixo, e nenhum componente conhece o banco.

## Bibliotecas

| Biblioteca | Papel | Por que esta |
| --- | --- | --- |
| React 19 + Vite 8 | UI e build | Ecossistema amplo, build rápido, PWA simples |
| TypeScript 6 | Linguagem | `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` |
| Zod 4 | Validação e tipos | Um schema gera o tipo e valida formulário, storage e API |
| React Hook Form 7 | Formulários | Pouca re-renderização, tipos de entrada e saída separados com Zod |
| @xyflow/react 13 | Canvas do quadro | Pan/zoom, toque, alças de conexão, setas, redimensionamento, minimapa |
| Zustand 5 | Estado do quadro | Store pequena e tipada |
| Tailwind CSS 4 | Estilo | Tokens semânticos pastéis em `@theme`; variante `pointer-coarse` para toque |
| lucide-react | Ícones | Traço fino e neutro, tipados |
| ESLint + typescript-eslint | Qualidade | `no-explicit-any` e todas as `no-unsafe-*` como erro; `as T` proibido |
| Vitest | Testes | Mesma configuração do Vite |

## Permissões e CRP

Com vínculo `ativo` e CRP `verificado`, a psicóloga tem acesso total ao que o paciente relata. O paciente não acessa nada do lado da psicóloga, exceto o que ela publica no caderno compartilhado e as mensagens da conversa. A regra fica no banco, em RLS (`supabase/migrations/`), e é espelhada em `src/domain/access.ts`.

| Tabela | Quem lê | Quem escreve |
| --- | --- | --- |
| perfis, psicologos | o próprio usuário | só a função de cadastro e a verificação |
| vinculos | as duas pontas | paciente aceita ou encerra |
| registros_ansiedade, registros_shutdown | paciente; psicóloga vinculada (tudo) | paciente |
| caderno_entradas (diário) | paciente; psicóloga vinculada | paciente (só o próprio) |
| caderno_entradas (publicações), caderno_anexos, bucket `caderno` | paciente; psicóloga vinculada | só a psicóloga autora |
| mensagens | participantes do vínculo | cada lado, como autor de si mesmo |
| anotacoes_clinicas | só a psicóloga autora | só a autora, com vínculo ativo |
| quadros | só a dona | só a dona |
| termos | qualquer pessoa | ninguém (migração; imutável) |
| termo_aceites, termo_revogacoes | o titular; psicóloga vinculada (os do paciente) | o titular, só acréscimo |
| termo_anotacoes (caixas abertas) | o dono; psicóloga vinculada (as do paciente) | o dono |
| solicitacoes_titular | o titular | o titular cria; a equipe atende |

Consentimento (`supabase/migrations/0003`): o banco confere o hash do texto aceito, as cláusulas destacadas e o papel do usuário. Sem consentimento vigente do paciente, nada novo entra em registros, caderno e mensagens; `vinculo_ativo()` também exige o consentimento vigente dos dois lados. Aceites e revogações não têm chave estrangeira para a conta, para que a prova do consentimento sobreviva à exclusão (LGPD art. 8º, § 2º).

Os anexos ficam num bucket privado do Supabase Storage, no caminho `<paciente>/<entrada>/<arquivo>`. O banco recusa arquivos acima de 25 MB e extensões executáveis (`.exe`, `.sh`, `.html` e outras), a mesma lista do app. `supabase/tests/` traz um roteiro que confere essas regras num Postgres local.

Validação do CRP em três camadas:

1. **Formato** (app): `06/123456`, `CRP 06/123456`, `CRP-06 123456`; separador obrigatório; inscrição de 3 a 6 dígitos.
2. **Consistência** (app e banco): a região existe (01 a 24) e atende a UF informada, conforme o [CFP, Conselhos pelo Brasil](https://site.cfp.org.br/cfp/sistema-conselhos/conselhos-pelo-brasil/). No banco, uma chave estrangeira `(crp_regiao, uf)` recusa a combinação errada e `unique (regiao, inscricao)` impede CRP duplicado.
3. **Verificação** (servidor): o cadastro nasce `pendente` até a confirmação no Cadastro Nacional do CFP. Não há API pública conhecida para isso, então a verificação é manual assistida.

## Experiência

- Fundo off-white quente e texto grafite; sem branco puro nem cores saturadas; contraste do texto acima de 7:1.
- Seis tons pastéis com quatro degraus cada (fundo, preenchimento, borda, texto).
- Alvos de toque de pelo menos 44 px; ações principais de registro com 56 px; alças do canvas de 22 px em telas de toque.
- Registros em crise: um passo por vez, opções em chips, "não sei" sempre aceito, botões no alcance do polegar.
- `prefers-reduced-motion` respeitado; erros anunciados com `role=alert`; foco sempre visível.
- O quadro de esquemas usa vocabulário neutro (caixas, disparadores, modos, respostas, notas, setas) e não cita abordagens teóricas.

## Próximos passos

1. Revisão jurídica dos termos e preenchimento do controlador e do encarregado de dados.
1. Conectar o Supabase (repositórios, Auth, Edge Function de cadastro).
2. Tela de chat com Realtime e anexo de registro como contexto.
3. Editor de anotações clínicas em blocos.
4. Rotas por papel e PWA instalável; depois, Capacitor.
5. Empacotar a fonte Atkinson Hyperlegible e auditar com leitor de tela.
6. Desfazer/refazer e exportação em imagem no quadro.
