# Psi: acompanhamento entre paciente e psicóloga

Aplicativo de acompanhamento clínico e comunicação direta entre paciente e psicóloga, com foco em
acessibilidade, clareza visual e tipagem rigorosa. Um único código web responsivo atende celular,
tablet e computador.

| Registro no celular | Quadro de esquemas no computador |
| --- | --- |
| <img src="docs/telas/mobile-registro.png" alt="Registro de ansiedade no celular, com opções em chips" width="260"> | <img src="docs/telas/desktop-seta.png" alt="Quadro com caixas ligadas por setas e o painel de edição da seta" width="560"> |

> **Estado:** núcleo funcional. Os dados ficam no navegador (`localStorage`); a conexão com o
> Supabase é o próximo passo. Não use com dados reais de pacientes nesta versão.

## O que já funciona

- **Registro de ansiedade e crise de pânico:** sintomas físicos, cognitivos e emocionais, o que foi feito
  para lidar, duração, intensidade e o que foi sentido. Quatro passos curtos, opções de tocar em vez de digitar.
- **Registro de shutdown e desregulação sensorial:** gatilhos sensoriais e de sobrecarga, sinais prévios,
  impacto, comunicação durante o episódio, estratégias de recuperação e tempo até voltar ao habitual.
- **Cadastro com papel** (paciente ou psicólogo). Para psicólogo, CRP obrigatório e validado em formato
  e em consistência com a UF de atuação.
- **Termo de consentimento no cadastro** (um para paciente, outro para psicóloga): resumo em linguagem
  simples, autorizações destacadas com marcação própria (dados de saúde, acesso da psicóloga, não ser
  serviço de emergência), texto completo recolhível, autorizações opcionais, aceite por responsável legal
  e caixas abertas para anotações. Cada aceite guarda versão e hash SHA-256 do texto. Na página
  **Privacidade** dá para reler o termo, editar as anotações, mudar as opcionais, fazer pedidos de titular
  (acesso, cópia, correção, exclusão) e revogar. **O texto é um rascunho e precisa de revisão jurídica.**
- **Caderno compartilhado:** o paciente escreve o diário; a psicóloga publica textos, referências
  bibliográficas e arquivos (PDF, Word, Excel, texto, imagens, apresentações, áudio e outros, até 25 MB
  cada). Imagens aparecem com prévia; executáveis e scripts são recusados.
- **Conversa** direta entre paciente e psicóloga.
- **Linha do tempo de evolução** com tudo o que o paciente relatou (registros, diário, mensagens).
- **Quadro de esquemas** (estilo Miro): caixas, setas direcionais, layouts prontos, pan/zoom, toque no
  tablet e atalhos no computador. A interface não cita nenhuma abordagem teórica.

## Quem vê o quê

| | Paciente | Psicóloga vinculada |
| --- | --- | --- |
| Registros de crise e shutdown, diário, mensagens do paciente | vê e escreve | vê tudo |
| Publicações no caderno e mensagens da psicóloga | só vê | escreve |
| Evolução, anotações clínicas e quadros de esquemas | **não vê** | vê e escreve |
| Aceite e caixas abertas do termo do paciente | vê e escreve | só vê |
| Aceite e caixas abertas do termo da psicóloga | **não vê** | vê e escreve |

A psicóloga só acessa um paciente com vínculo ativo e CRP verificado. As regras ficam no banco
(Row-Level Security) e são espelhadas no app em `src/domain/access.ts`, com testes dos dois lados.
Na demonstração, a opção **Ver como** alterna entre as duas contas.

## Como rodar

Requer Node.js 22 ou mais recente.

```bash
npm install
npm run dev      # abre em http://localhost:5173
npm run check    # tipos + lint (sem any) + testes
npm run build    # gera a versão de produção em dist/
```

## Stack

React 19, TypeScript 6 em modo estrito, Vite, Tailwind CSS 4, Zod 4, React Hook Form,
React Flow (`@xyflow/react`), Zustand e lucide-react. Banco planejado: Supabase (Postgres com
Row-Level Security). Detalhes e justificativas em [docs/ARQUITETURA.md](docs/ARQUITETURA.md).

## Regras de qualidade

- `strict`, `noUncheckedIndexedAccess` e `exactOptionalPropertyTypes` ligados.
- **Proibido `any`:** o ESLint trata `no-explicit-any` e todas as regras `no-unsafe-*` como erro, e
  asserções `x as T` não são permitidas (só `as const`).
- Dados externos entram como `unknown` e só viram tipos do domínio depois de validados por Zod.
- A integração contínua (`.github/workflows/ci.yml`) roda tipos, lint, testes e build a cada push.

## Estrutura

```text
src/
  domain/      tipos + schemas Zod (fonte única da verdade), sem React
  data/        contratos de repositório + implementação local
  state/       estado do quadro (Zustand) e mapeamento para o React Flow
  ui/
    atoms/     Button, TextInput, TextArea, Label, ToggleChip, FieldMessage, Surface, Heading
    cells/     FormField, ChipGroup, ChoiceGroup, DurationPicker, IntensityScale, StepIndicator
    systems/   formulários de registro, cadastro, linha do tempo e o quadro (canvas/)
    templates/ AppShell, StepFlowTemplate
    pages/     páginas do paciente e do psicólogo
supabase/migrations/   esquema Postgres com Row-Level Security
docs/                  arquitetura e capturas de tela
```

## Quadro de esquemas: atalhos

- Botões da barra criam caixas; duplo clique no fundo ou a tecla **N** criam uma caixa de texto.
- Arraste de uma bolinha da borda até outra caixa para criar uma seta.
- Selecione uma seta para mudar a direção (→, ↔, linha), deixá-la tracejada ou dar um rótulo.
- **Delete** apaga a seleção; **Ctrl/Cmd+S** salva (o quadro também salva sozinho).

## Privacidade

Este projeto lida com dados sensíveis de saúde (LGPD, art. 11). Nunca versione arquivos `.env`
ou chaves; use `.env.example` como modelo. O acesso do psicólogo aos dados do paciente depende
de vínculo aceito pelo paciente, de CRP verificado e do consentimento vigente dos dois lados, e é
imposto no banco. Revogar o termo pausa novos registros e corta o acesso da psicóloga pelo app.
Os textos dos termos ficam em `src/domain/consent-texts.ts`; ao mudar um texto, suba a versão e gere
a migração com `npx jiti scripts/termos-sql.ts` (um teste falha se app e banco divergirem).

## Licença

Distribuído sob a [Apache License 2.0](LICENSE). Copyright 2026 Kassia; veja também [NOTICE](NOTICE).
