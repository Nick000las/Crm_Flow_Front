# Sprint 1 — tarefas para agentes

> Quebra do [`sprint-1.md`](sprint-1.md) em tarefas pequenas, uma por agente. O `sprint-1.md` continua sendo a fonte das decisões; aqui só está **como executar**.
> Cada tarefa = 1 agente = 1 PR. Marque `[x]` ao concluir.

> **Conferência de 08/12/2026** (branch `Sprint1` do back e do front): `[x]` nas tarefas = código ligado e, quando o item pede, teste existente. Nada foi provado com a Meta ou a IA reais. Os itens que já estavam marcados não foram reconferidos. O que segue em `[ ]`:
>
> - **CT-01, CT-02:** faltam as assinaturas.
> - **INT-B1:** `atendimento/index.js` ainda importa direto o controller de uso de IA e três ganchos (anonimização, arquivos, reconcile), que não têm pasta própria; a subida real do servidor não foi conferida.
> - **S1-A06:** os tiques azuis e o "digitando…" só podem ser conferidos com a Meta real.
> - **S1-B01:** a conversa ainda pode nascer sem pessoa (duplicidade "avisar", decisão D-C3-7; sem usuário bot ou erro do CRM).
>
> **Corrigido depois da conferência (08/12/2026):** S1-B03, S1-B09, S1-B10, S1-B11, S1-C02, S1-C07 e parte do INT-B1. Testes de banco rodados em Postgres descartável, com as 86 migrations: RLS, isolamento, FK, Kanban e recuperação de senha passaram; `*.db.test.js` com 687 aprovados, 4 pulados e 1 falha no intermitente `quadro-tempo-real.db.test.js`, que passou em 3 repetições. No banco de desenvolvimento (Neon), as 27 migrations pendentes foram aplicadas, incluindo as 3 do Kanban (`0031`, `0032`, `0050`); o de produção não foi tocado.
>
> A lista "Pronto (vale para toda tarefa)" é um modelo por tarefa e não foi marcada.

## 1. Como usar

1. **Rode por ondas** (seção 4). Dentro de uma onda as tarefas são independentes e podem rodar em paralelo; uma onda só começa quando a anterior foi mergeada.
2. **Prompt do agente:** cole o bloco da tarefa e acrescente: _"Leia `docs/sprint-1.md`, `docs/bot/contratos.md` e as instruções do repositório (`.agents/` no front, `CLAUDE.md`/`docs/padrao-de-codigo.md` no back) antes de começar. Não edite arquivos fora dos listados em **Arquivos**. Não faça commit na `main`."_
3. **Repositórios:** `back` = `Crm_Flow_Back`, `front` = `Crm_Flow_Front`.
4. **Modelo:** use o indicado em cada tarefa (critério na seção 2). Se um agente Haiku ou Sonnet travar duas vezes, suba um nível.
5. **Arquivos compartilhados** (`atendimento/index.js`, `constants.js`, schemas comuns, rotas e menu do front, `query-keys.js`) só são editados pelas tarefas **INT** (seção 5.0). As outras tarefas criam o próprio arquivo de registro (ex.: `inbox/registro.js`) e a INT liga tudo.
6. **Migrations pré-alocadas:** cada tarefa que cria tabela já tem o número reservado. Nunca use outro número; se a tarefa não precisar, deixe o número vago.

### Pronto (vale para toda tarefa)

- [ ] Testes novos cobrindo o "Pronto quando" da tarefa
- [ ] `pnpm lint` e testes do repositório passando (no front: `pnpm check` e `pnpm test:e2e`)
- [ ] Tabela nova: `test:rls-coverage`, `test:tenant-isolation` e `test:fk-coverage` passando
- [ ] Nenhum dos 6 testes obrigatórios (seção 3) quebrado
- [ ] PR cita a referência de mercado usada, quando houve escolha de padrão
- [ ] Doc da área atualizado (`atendimento.md`, `crm-*.md` ou `plataforma.md`)

## 2. Qual modelo para quê

| Modelo                               | Custo (entrada/saída por 1M tokens) | Quando usar                                                                                                                                                |
| ------------------------------------ | ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Opus 5.5** (`claude-opus-5-5`)     | US$ 4 / 20                          | Modelo máximo desta sprint. Cérebro do bot, segurança do prompt, contratos, concorrência, idempotência, tempo real, permissões e regras com várias pontas. |
| **Sonnet 5.5** (`claude-sonnet-5-5`) | US$ 2 / 10                          | CRUD com regra simples, telas, integrações já desenhadas, pesquisa com fontes. A maioria dos itens M.                                                      |
| **Haiku 5.5** (`claude-haiku-5-5`)   | US$ 0,10 / 0,50                     | Itens P de escopo fechado: filtros, atalhos, avisos, textos, um campo novo numa tela pronta.                                                               |

Resumo da distribuição: Opus 20 · Sonnet 41 · Haiku 23 (84 tarefas). O Fable não é usado: o modelo máximo desta sprint é o Opus.

## 3. Testes obrigatórios (seção 6 do sprint-1)

Cada um tem dono; os outros só não podem quebrá-lo.

| #   | Teste                                      | Tarefa dona |
| --- | ------------------------------------------ | ----------- |
| T1  | Gates de RLS em toda tabela nova           | toda tarefa |
| T2  | Envio idempotente                          | S1-A03      |
| T3  | BOT só faz o que foi liberado (C2)         | S1-B06      |
| T4  | Opt-out antes de marketing                 | S1-B05      |
| T5  | Teto de IA                                 | S1-C12      |
| T6  | Bot calado com humano na conversa (TRA-07) | S1-D07      |

## 4. Ondas

| Onda                    | Tarefas                                                                                                                                                                           | Fecha     |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| **0 — Contratos**       | CT-01, CT-02, S1-X01, S1-C13                                                                                                                                                      | Contratos |
| **1 — Base**            | INT-B1, INT-F1, S1-A01, C6V2-back, S1-B03, S1-B12-back, S1-G01-back, C11-back, C12-back                                                                                           | —         |
| **2 — M1**              | S1-A02, S1-B01, S1-B12-front, S1-B13, S1-G01-front, S1-C06-front, S1-E06-back                                                                                                     | —         |
| **3 — M1**              | S1-A03, S1-A05, S1-A06, S1-A07, S1-A08, S1-A09, S1-B02, S1-B04, S1-E01-back, S1-E04-back, S1-C05                                                                                  | —         |
| **4 — M1**              | S1-A04, S1-B05, S1-E01-front                                                                                                                                                      | **M1**    |
| **5 — inbox + M2 base** | S1-E02, S1-E03, S1-E04-front, S1-E05, S1-E06-front, S1-E07, S1-E08, S1-E09, S1-E10, S1-C01, S1-B06, S1-B07-back, S1-B09, S1-B10, S1-B11, S1-G02, S1-G04, S1-G05-back, S1-F01-back | —         |
| **6 — M2 + M3 + M4**    | S1-C02, S1-C03, S1-C04, S1-C07, S1-C08, S1-C10, S1-C11, S1-C12, S1-D01-back, S1-D04, S1-B08, S1-G03, S1-G05-front, S1-F01-front, S1-F02, S1-F03, S1-G06-back                      | —         |
| **7 — M2 + M3 + M4**    | S1-C09, S1-D01-front, S1-D02, S1-D03, S1-D05, S1-D06, S1-D07, S1-D09, S1-F04, S1-F05, S1-G06-front                                                                                | **M2–M4** |
| **8 — Fechamento**      | INT-B2, INT-F2, FIM-01                                                                                                                                                            | Sprint    |

> Para respeitar a divisão Dev A / Dev B, entregue as tarefas de cada bloco ao dev dono (seção 5 do sprint-1). Os agentes do Dev A trabalham em `inbox/`, `templates/`, `configuracao/`, `conhecimento/` e `nucleo/crm/`; os do Dev B em `canais/`, `envio/`, `bot/`, `transbordo/` e no C6 do core.

### Migrations reservadas

> Renumeradas em 06/12/2026: o Prisma aplica pela ordem do número, então toda migration da Sprint 1 vem depois da última aplicada (`0073`). Com os números antigos, a `0062` (chave do bot) rodava antes da tabela de canais (`0070`) num banco novo e falhava.

| Número    | Tarefa        | Número    | Tarefa        |
| --------- | ------------- | --------- | ------------- |
| 0090      | S1-B12-back   | 0074      | S1-A02        |
| 0094      | S1-B07-back   | 0075      | S1-A03        |
| 0095      | S1-E03        | 0076      | C6V2-back     |
| 0096      | S1-F01-back   | 0077      | S1-C01        |
| 0097      | S1-F02        | 0078      | S1-C03        |
| 0091      | C11-back      | 0079      | S1-C05        |
| 0092      | S1-G01-back   | 0080      | S1-D01-back   |
| 0098      | S1-G04        | 0081      | S1-D02        |
| 0099      | S1-G05-back   | 0082      | S1-D04        |
| 0100      | S1-G03        | 0083      | S1-D07        |
| 0101      | S1-E06-back   | 0084      | S1-D09        |
| 0093      | S1-B03        | 0085      | S1-C09        |
| 0102–0103 | reserva Dev A |           |               |
|           |               | 0086      | S1-C11        |
|           |               | 0087–0089 | reserva Dev B |

---

## 5. Tarefas

### 5.0 Contratos e integração

#### CT-01 · Contratos C3 v2, C10, C11 e C12 — **Opus 5.5** · back (docs) · Dev A

- [x] Escrever em `docs/bot/contratos.md` as assinaturas de `buscarPessoasParaVinculo`, `listarCatalogo`, `obterDestinoOportunidade` e o telefone internacional em `identificarOuCriarPessoa` (C3 v2)
- [x] C10: cadastro, envio à Meta, status por `message_template_status_update`, variáveis só de campos legíveis pelo BOT
- [x] C11: formato de `obterContextoDoNegocio(tenantId)`, regra de cache e de invalidação
- [x] C12: `avisarConversa(tenantId, conversaId, tipo)`, tipos aceitos e payload do socket `/atendimento` (só ids)
- [ ] Pronto: Dev A e Dev B assinaram

#### CT-02 · Contratos C6 v2 e C9 — **Opus 5.5** · back (docs) · Dev B

- [x] C6 v2: `registrarUsoIA` com `unidade` (`tokens` | `minutos`) e `quantidade`; `PRECOS_IA` versionado com preço por minuto; teto único em centavos
- [x] C9: interface do adaptador (`enviar`, `marcarComoLida`, `indicarDigitando`, `capacidades`) e códigos de erro
- [ ] Pronto: Dev A e Dev B assinaram

#### INT-B1 · Esqueleto de registro do back — **Haiku 5.5** · back · Depende: CT-01, CT-02

- [x] Criar as pastas `inbox/`, `templates/`, `configuracao/`, `conhecimento/`, `canais/`, `envio/`, `bot/`, `transbordo/` em `src/modules/nucleo/atendimento/`, cada uma com `registro.js` vazio
- [ ] `atendimento/index.js` só importa os `registro.js`
- [ ] Pronto: servidor sobe e testes atuais passam

#### INT-F1 · Esqueleto de rotas do front — **Haiku 5.5** · front · Depende: CT-01

- [x] Criar as rotas vazias `/atendimento/inbox`, `/atendimento/templates` e `/atendimento/configuracoes` (com seções Bot, Instruções, Persona, Horário, Base, Campos e Simulador), lazy, com `PageHeader`
- [x] Itens no menu do módulo Atendimento e chaves em `query-keys.js`
- [x] Pronto: as telas abrem vazias, sem erro, e o e2e atual passa

#### INT-B2 · Integração final do back — **Sonnet 5.5** · back · Onda 8

- [x] Conferir que todo `registro.js` está ligado e sem rota duplicada
- [x] Rodar o roteiro de ponta a ponta do sprint-1 (seção 13) contra o banco de teste
- [x] Pronto: 6 testes obrigatórios verdes

#### INT-F2 · Integração final do front — **Sonnet 5.5** · front · Onda 8

- [x] Revisar menu, tutoriais (`src/lib/tours.js`) e estados vazios das telas novas
- [x] e2e do fluxo: mensagem chega no inbox → rascunho do bot → aprovar → enviado
- [x] Pronto: `pnpm check` e `pnpm test:e2e` verdes

#### FIM-01 · Critério de saída e docs — **Sonnet 5.5** · back + front

- [x] Marcar os itens da seção 13 do sprint-1 com evidência (link de PR ou teste)
- [x] Atualizar `atendimento.md`, `crm-*.md`, `plataforma.md` e a seção 13 do `docs/bot/README.md` (texto da seção 14)
- [x] Checklist "Antes de ligar no piloto" (seção 12) com dono e status

---

### 5.1 Bloco A — Envio e canal (Dev B)

#### S1-A01 · Adaptador de canal + WhatsApp oficial (C9) — **Opus 5.5** · back · Depende: CT-02

Arquivos: `atendimento/canais/`

- [x] `whatsapp.canal.js` com `capacidades` e os três métodos do C9
- [x] Registro de adaptadores por `tipo`, pronto para um segundo (Bloco H)
- [x] Erros da Meta mapeados para os códigos do contrato
- [x] Pronto: inbox e bot só enviam pelo adaptador (nenhum `fetch` direto à Meta fora dele)

#### S1-A02 · Envio: texto, botões, listas e mídia (CAN-01, ENT-06) — **Opus 5.5** · back · Depende: S1-A01 · Migration 0074

Arquivos: `atendimento/envio/`

- [x] Serviço de envio grava a mensagem de saída antes de chamar o adaptador
- [x] Texto, botões, listas e mídia (mídia pelo armazenamento do core, C5)
- [x] Guarda `external_id`; status de entrega atualizado pelo webhook
- [x] Pronto: mensagem sai, recebe `external_id` e status de entrega

#### S1-A03 · Fila de envio com retentativa e limite da Meta (OPS-01) — **Opus 5.5** · back · Depende: S1-A02 · Migration 0075

- [x] Job no `atendimento.worker.js` com chave de idempotência por mensagem
- [x] Retentativa com backoff só para erro transitório; limite de taxa por número
- [x] **T2:** o mesmo job rodando duas vezes não manda duas mensagens
- [x] Pronto: falha transitória reenvia; envio idempotente

#### S1-A04 · Ordem das mensagens de saída (OPS-08) — **Sonnet 5.5** · back · Depende: S1-A03

- [x] Fila serializada por conversa
- [x] Pronto: duas respostas seguidas chegam na ordem (teste)

#### S1-A05 · Motivo do erro de entrega (OPS-07) — **Haiku 5.5** · back · Depende: S1-A02

- [x] Tabela `erro_codigo` → texto em português
- [x] Expor o motivo na API da mensagem
- [x] Pronto: motivo em português disponível ao inbox

#### S1-A06 · Marcar como lida e "digitando…" (RESP-08) — **Haiku 5.5** · back · Depende: S1-A01

- [x] Chamar `marcarComoLida` ao abrir/responder e `indicarDigitando` antes de enviar
- [ ] Pronto: cliente vê os tiques azuis e o indicador

#### S1-A07 · Alerta de canal desconectado (OPS-06) — **Sonnet 5.5** · back · Depende: S1-A02

- [x] Detectar token expirado/erro de autenticação e mover o canal para `erro`
- [x] Notificação no sino para DONO e MASTER (sem duplicar enquanto continuar em erro)
- [x] Pronto: DONO e MASTER avisados no sino

#### S1-A08 · Janela de 24 h (INB-11) — **Sonnet 5.5** · back · Depende: S1-A02

- [x] Calcular a janela pela última mensagem recebida
- [x] Recusar texto livre fora dela com erro próprio, antes de chamar a Meta
- [x] Expor `janelaAbertaAte` na conversa (o inbox usa)
- [x] Pronto: envio livre fora da janela é recusado antes de ir à Meta

#### S1-A09 · Chamar `avisarConversa` (C12) — **Haiku 5.5** · back · Depende: C12-back, S1-A02

- [x] Chamar ao gravar mensagem, status, rascunho e transbordo
- [x] Pronto: o inbox atualiza sozinho

---

### 5.2 Bloco B — Pessoa e CRM (Dev A)

#### S1-B01 · Criar pessoa quando o telefone não acha ninguém (CAN-08, CRM-01) — **Sonnet 5.5** · back · Depende: CT-01

Arquivos: `nucleo/crm/` (API pública)

- [x] `identificarOuCriarPessoa` cria com origem `whatsapp` quando não acha
- [x] Ligação da conversa com a pessoa criada
- [ ] Pronto: toda conversa nova tem pessoa

#### S1-B02 · 9º dígito no fluxo de criar (CAN-09) — **Haiku 5.5** · back · Depende: S1-B01

- [x] Normalizar antes de buscar e antes de criar
- [x] Pronto: mesmo número com e sem o 9 vira uma pessoa só (teste)

#### S1-B03 · Telefone internacional no CRM — **Sonnet 5.5** · back + front · Migration 0093

- [x] Back: tipo Telefone aceita E.164 internacional; brasileiro continua igual
- [x] Front: campo Telefone da ficha e do formulário aceita `+` e DDI, com máscara só para +55
- [x] Pronto: contato estrangeiro ganha pessoa; brasileiro sem mudança

#### S1-B04 · Opt-out de contato sem pessoa — **Haiku 5.5** · back · Depende: S1-B01

- [x] Criar a pessoa antes de tratar "PARAR"
- [x] Pronto: nenhum "PARAR" é perdido (teste)

#### S1-B05 · Confirmação do opt-out ao cliente (PRO-12) — **Sonnet 5.5** · back · Depende: S1-A02, S1-B04

- [x] Mensagem de confirmação pelo adaptador
- [x] **T4:** template de marketing nunca sai para quem está em opt-out
- [x] Pronto: cliente recebe a confirmação; T4 passa

#### S1-B06 · Gravar campos extraídos, só os liberados ao BOT (CRM-02) — **Opus 5.5** · back · Depende: C2 (Sprint 0)

- [x] Endpoint/serviço de gravação pelo ator BOT checando a permissão do C2 campo a campo
- [x] Campo sem permissão: 403 e pendência para o atendente
- [x] **T3:** BOT só faz o que foi liberado
- [x] Pronto: campo sem permissão dá 403 e vai para o atendente

#### S1-B07-back · Oportunidade criada pelo bot + segunda venda (CRM-03) — **Opus 5.5** · back · Depende: CT-01 · Migration 0094

- [x] Config de destino (pipeline e etapa) por ação; `obterDestinoOportunidade`
- [x] Se já há oportunidade **aberta** no pipeline, atualiza; senão cria
- [x] Pronto: oportunidade aberta é atualizada, não duplicada

#### S1-B08 · Tela do destino da oportunidade — **Haiku 5.5** · front · Depende: S1-B07-back

Arquivos: CRM → Configurações → Assistente

- [x] Por ação: seletor de pipeline e etapa (etapas filtradas pelo pipeline)
- [x] Pronto: configurável em Configurações → Assistente

#### S1-B09 · Tags automáticas (CRM-05) — **Haiku 5.5** · back · Depende: C3

- [x] Bot aplica só tags existentes, pela API pública
- [x] Pronto: tag aplicada aparece na pessoa

#### S1-B10 · Resumo da conversa como atividade (CRM-06, CRM-11) — **Sonnet 5.5** · back · Depende: C3

- [x] Atividade concluída do tipo WhatsApp com o resumo
- [x] Atualiza a última interação e zera o "esfriando"
- [x] Pronto: resumo na ficha; esfriando zera

#### S1-B11 · Pessoa arquivada: bot lê, não grava — **Sonnet 5.5** · back · Depende: C3

- [x] Bloquear toda escrita do BOT em pessoa arquivada
- [x] Evento de aviso para o inbox (via C12)
- [x] Pronto: escrita não acontece e há aviso no inbox

#### S1-B12-back · Catálogo de produtos e serviços (CAT-01) — **Sonnet 5.5** · back · Migration 0090

- [x] Tabela com nome, descrição, preço ou "a partir de", ativo; RLS
- [x] CRUD com permissão de DONO
- [x] Pronto: CRUD funcionando com testes

#### S1-B12-front · Tela do catálogo — **Sonnet 5.5** · front · Depende: S1-B12-back

Arquivos: nova seção em CRM → Configurações

- [x] Lista, criar, editar, desativar; preço em BRL e opção "a partir de"
- [x] Segue `ui-and-theming.md` (Excluir no menu "⋯", estados vazio/carregando/erro)
- [x] Pronto: CRUD pela tela, com e2e

#### S1-B13 · `listarCatalogo` na API pública (BC-04) — **Haiku 5.5** · back · Depende: S1-B12-back

- [x] Só itens ativos, com preço e descrição
- [x] Pronto: bot lê preço e descrição

---

### 5.3 Bloco C — Cérebro do bot (Dev B, menos C06)

#### C6V2-back · Uso de IA por unidade (C6 v2) — **Sonnet 5.5** · back · Depende: CT-02 · Migration 0076

Arquivos: `src/core/**` (só o C6)

- [x] `registrarUsoIA` com `unidade` e `quantidade`; nova versão de `PRECOS_IA` com preço por minuto
- [x] Teto continua único, em centavos
- [x] Pronto: tokens e minutos somam no mesmo teto (teste)

#### S1-C01 · Orquestrador da resposta — **Opus 5.5** · back · Depende: S1-A01, C6V2-back, C11-back · Migration 0077

Arquivos: `atendimento/bot/`

- [x] Monta contexto: conversa, pessoa, base (C11)
- [x] Chama `gerarRespostaIA`; decide responder, perguntar ou transbordar
- [x] Uma resposta por rodada, registrada e auditável
- [x] Modo teste (para o simulador): não envia à Meta nem grava no CRM
- [x] Pronto: uma resposta por rodada, registrada e auditável

#### S1-C02 · Juntar mensagens picadas (ENT-03) — **Sonnet 5.5** · back · Depende: S1-C01

- [x] Janela de espera configurável antes de responder
- [x] Pronto: três mensagens seguidas geram uma resposta

#### S1-C03 · Português informal, intenção, figurinha e reação (ENT-01, 08, 12) — **Sonnet 5.5** · back · Depende: S1-C01 · Migration 0078

- [x] Intenção gravada na conversa
- [x] Figurinha e reação não quebram o fluxo
- [x] Pronto: intenção gravada; figurinha não quebra

#### S1-C04 · Extrair dados para o CRM (ENT-14) — **Opus 5.5** · back · Depende: S1-C01, S1-B06

- [x] Proposta de preenchimento só para campos liberados; grava via S1-B06
- [x] Pronto: nada fora do liberado é proposto

#### S1-C05 · Transcrição de áudio (ENT-02, INB-22) — **Sonnet 5.5** · back · Depende: C6V2-back · Migration 0079

- [x] Ator `sistema`; OpenAI em produção, Whisper da Groq em teste (só dados fictícios)
- [x] Uso registrado em minutos (C6 v2)
- [x] Texto disponível para o inbox abaixo do player
- [x] Pronto: áudio tem texto; uso por minuto registrado

#### S1-C07 · Responder só com a base, sem promessas (BC-05, SEG-04) — **Opus 5.5** · back · Depende: S1-C01

- [x] Sem informação na base: diz que vai verificar e transborda
- [x] Lista de promessas proibidas configurável
- [x] Pronto: casos no simulador cobrindo os dois

#### S1-C08 · Regras de resposta (RESP-01, 02, 03, 04, 06, 09, 10, 11, 17) — **Opus 5.5** · back · Depende: S1-C01, C11-back

- [x] Tom, persona, aviso de assistente virtual, instruções do dono, respostas curtas
- [x] Pergunta quando ambíguo, memória da conversa, recusa fora do negócio, personalização com o CRM
- [x] Pronto: cada regra coberta por um caso no simulador

#### S1-C09 · Boas-vindas, inatividade e fora do horário (CAN-10, RESP-14, 16) — **Sonnet 5.5** · back + front · Depende: S1-C01, S1-G05-back · Migration 0085

- [x] Back: três textos configuráveis e os gatilhos
- [x] Front: campos na seção Bot das configurações
- [x] Pronto: os três textos são configuráveis

#### S1-C10 · Qualificação, preço e lead quente (VEN-01, 04, 09) — **Opus 5.5** · back · Depende: S1-C01, S1-B13

- [x] Perguntas de qualificação; regra de preço usando o catálogo
- [x] Lead quente notifica o responsável com resumo
- [x] Pronto: notificação com resumo

#### S1-C11 · Segurança do prompt e anti-loop (SEG-02, 03, 14, 15) — **Opus 5.5** · back · Depende: S1-C01 · Migration 0086

- [x] Mascarar cartão, senha e documentos antes do modelo
- [x] Resistência a manipulação; propósito definido
- [x] Limite anti-loop: pausa e chama humano
- [x] Pronto: dados sensíveis não vão ao modelo; loop pausa e chama humano (testes)

#### S1-C12 · Plano B se a IA cair ou bater o teto (OPS-03) — **Sonnet 5.5** · back · Depende: S1-C01

- [x] `semIA`: mensagem padrão e transbordo automático
- [x] **T5:** chamada acima do teto não sai
- [x] Pronto: T5 passa

---

### 5.4 Bloco D — Transbordo e modo sombra (Dev B)

#### S1-D01-back · Rascunho pendente e aprovação (SOM-01, 02) — **Opus 5.5** · back · Depende: S1-C01 · Migration 0080

- [x] Em modo `shadow`, resposta vira rascunho; ações aprovar, editar e assumir
- [x] Pronto: nada do bot sai sem aprovação em `shadow` (teste)

#### S1-D01-front · Painel do rascunho no inbox — **Sonnet 5.5** · front · Depende: S1-D01-back, S1-E01-front

Arquivos: componente próprio montado no espaço deixado pelo inbox

- [x] Mostrar rascunho com Aprovar, Editar e Assumir; atalhos de teclado
- [x] Pronto: rascunho aprovado pelo inbox sai para o cliente (e2e)

#### S1-D02 · Prazo de aprovação (SOM-07) — **Sonnet 5.5** · back + front · Depende: S1-D01-back · Migration 0081

- [x] Back: job do prazo com as opções enviar, segurar ou avisar o cliente
- [x] Front: escolha nas configurações do Bot
- [x] Pronto: configurável e testado

#### S1-D03 · Fila de aprovações (SOM-08) — **Haiku 5.5** · front · Depende: S1-D01-back, S1-E02

- [x] Filtro "aguardando aprovação" com contador
- [x] Pronto: filtro com contador

#### S1-D04 · Pedir humano, regra e palavras de risco (TRA-01, 02, 12) — **Opus 5.5** · back · Depende: S1-C01 · Migration 0082

- [x] Três gatilhos de transbordo, cada um com motivo
- [x] Pronto: os três disparam transbordo com motivo

#### S1-D05 · Resumo para o atendente (TRA-03) — **Sonnet 5.5** · back + front · Depende: S1-D04

- [x] Motivo, resumo e dados coletados; exibido no topo da conversa no inbox
- [x] Pronto: atendente vê o resumo ao assumir

#### S1-D06 · Transbordo fora do horário (TRA-05) — **Haiku 5.5** · back · Depende: S1-D04, S1-G05-back

- [x] Mensagem com promessa de retorno (próximo horário útil)
- [x] Pronto: cliente sabe quando a equipe responde

#### S1-D07 · Devolver ao bot, bot calado e pausa (TRA-06, 07, 13) — **Opus 5.5** · back + front · Depende: S1-D04 · Migration 0083

- [x] Back: humano na conversa cala o bot; pausa usa modo `desativado` com prazo
- [x] Front: botões "Devolver ao bot" e "Pausar bot" na conversa
- [x] **T6:** bot calado com humano na conversa
- [x] Pronto: T6 passa

#### S1-D09 · Auditoria das respostas do bot (SEG-05) — **Sonnet 5.5** · back · Depende: S1-D01-back · Migration 0084

- [x] Por resposta: o que respondeu, com base em quê, quem aprovou; sem o prompt no log
- [x] Consulta por conversa
- [x] Pronto: consulta funcionando com teste

---

### 5.5 Bloco E — Inbox (Dev A)

#### C12-back · Tempo real da conversa (C12) — **Opus 5.5** · back · Depende: CT-01

Arquivos: `atendimento/inbox/`

- [x] `avisarConversa` e namespace `/atendimento` no socket, só com ids, como o quadro comercial
- [x] Respeita quem pode ver a conversa
- [x] Pronto: evento chega ao cliente certo (teste)

#### S1-E01-back · API do inbox (INB-01, 02) — **Opus 5.5** · back · Depende: S1-A02, C12-back

- [x] Listar conversas e mensagens com paginação e status de entrega
- [x] Pronto: API com testes

#### S1-E01-front · Caixa de entrada (INB-01, 02) — **Opus 5.5** · front · Depende: S1-E01-back

Arquivos: `src/modules/atendimento/` (pastas `inbox`)

- [x] Lista de conversas + conversa aberta + campo de resposta
- [x] Tempo real pelo socket; tiques de status; motivo do erro (S1-A05)
- [x] Bloqueio de texto livre fora da janela (S1-A08) com caminho para template
- [x] Espaços reservados para o painel do rascunho e a fila (Bloco D)
- [x] Pronto: mensagem chega sem recarregar, com os tiques (e2e)

#### S1-E02 · Filtros do inbox (INB-03) — **Haiku 5.5** · back + front · Depende: S1-E01-front

- [x] Minhas, sem dono, com bot, aguardando humano, encerradas, com contagem
- [x] Pronto: cinco filtros com contagem

#### S1-E03 · Atribuir e transferir (INB-08) — **Sonnet 5.5** · back + front · Depende: S1-E01-front · Migration 0095

- [x] Atribuir, transferir com nota opcional; histórico na conversa
- [x] Pronto: transferência com nota

#### S1-E04-back · Envio de mídia pelo atendente (INB-09) — **Sonnet 5.5** · back · Depende: S1-A02

- [x] Upload pelo armazenamento do core (C5); áudio, imagem e documento
- [x] Pronto: API com testes

#### S1-E04-front · Anexar e colar mídia (INB-09) — **Sonnet 5.5** · front · Depende: S1-E04-back, S1-E01-front

- [x] Botão de anexo, arrastar e **colar** na conversa; prévia antes de enviar
- [x] Pronto: colar imagem envia (e2e)

#### S1-E05 · Quem vê conversa e mídia (EQP-06) — **Opus 5.5** · back · Depende: S1-E01-back

- [x] OPERADOR vê as suas e as sem dono; DONO vê tudo; vale para mídia e socket
- [x] Remove a regra provisória do B5
- [x] Pronto: testes de permissão por papel

#### S1-E06-back · Vincular conversa à mão — **Haiku 5.5** · back · Depende: CT-01 · Migration 0101

- [x] Endpoint usando `buscarPessoasParaVinculo`
- [x] Pronto: contato sem pessoa ganha vínculo

#### S1-E06-front · Tela de vínculo manual — **Haiku 5.5** · front · Depende: S1-E06-back, S1-E01-front

- [x] Buscar pessoa e vincular a partir da conversa
- [x] Pronto: vínculo pela tela

#### S1-E07 · Atalho "abrir ficha" — **Haiku 5.5** · front · Depende: S1-E01-front

- [x] Um clique abre a ficha da pessoa
- [x] Pronto: e2e do atalho

#### S1-E08 · Contexto da venda na lista (referência: Close) — **Sonnet 5.5** · back + front · Depende: S1-E01-front

- [x] Status e valor da oportunidade em cada linha; troca de status ali mesmo
- [x] Pronto: sem abrir a conversa

#### S1-E09 · Atalhos de teclado (referência: Chatwoot) — **Haiku 5.5** · front · Depende: S1-E01-front

- [x] J/K, ⌘↵, ⌘E, ⌘/ (lista de atalhos); sem conflito com a paleta ⌘K
- [x] Pronto: funcionam sem o mouse

#### S1-E10 · Notificar o atendente (TRA-10) — **Sonnet 5.5** · front · Depende: S1-E01-front, C12-back

- [x] Sino, notificação do navegador (com permissão) e contador; som opcional
- [x] Pronto: som e notificação do navegador

> Feito no front: contador no menu (derivado da lista, ver abaixo), notificação do navegador pedida só no botão "Ativar notificações" do inbox, som opcional (Web Audio, desligado). O socket agora também roda fora do inbox (`NotificadorDoInbox` no shell). O back ainda não manda contagem de não lidas: o contador usa "última mensagem é do cliente e ainda não vista neste navegador" nas conversas carregadas (20 por página, mostra `20+` se há mais). Pedido ao back: `naoLidas` por conversa e total em `GET /atendimento/conversas`, e `mensagemId` no aviso `mensagem` do C12.

---

### 5.6 Bloco F — Templates (Dev A)

#### S1-F01-back · Cadastrar template e enviar à Meta (PRO-01) — **Sonnet 5.5** · back · Depende: CT-01, S1-A01 · Migration 0096

- [x] Texto, variáveis, botões, categoria; envio para aprovação
- [x] Pronto: template vai para aprovação

#### S1-F01-front · Tela de templates — **Sonnet 5.5** · front · Depende: S1-F01-back

- [x] Lista, criar e editar com prévia da mensagem
- [x] Pronto: e2e de criação

#### S1-F02 · Status e motivo de rejeição (PRO-02) — **Haiku 5.5** · back + front · Depende: S1-F01-back · Migration 0097

- [x] Webhook `message_template_status_update`; selo Pendente/Aprovado/Rejeitado com motivo
- [x] Pronto: status sincroniza

#### S1-F03 · Variáveis do CRM (PRO-03) — **Sonnet 5.5** · back + front · Depende: S1-F01-back

- [x] Só campos legíveis pelo BOT (C2); `{{nome}}` preenchido no envio
- [x] Pronto: variável preenchida no envio

#### S1-F04 · Enviar template pelo inbox (INB-12) — **Sonnet 5.5** · front + back · Depende: S1-F01-front, S1-A08, S1-E01-front

- [x] Fora da janela: escolher template aprovado, preencher variáveis e enviar
- [x] Respeita opt-out (T4)
- [x] Pronto: e2e fora da janela

#### S1-F05 · Aviso de custo por categoria — **Haiku 5.5** · front · Depende: S1-F01-front

- [x] Aviso: marketing custa cerca de 9 vezes a utilidade
- [x] Pronto: dono vê a categoria antes de enviar

---

### 5.7 Bloco G — Configuração, base e teste (Dev A)

#### C11-back · Contexto do negócio (C11) — **Sonnet 5.5** · back · Depende: CT-01 · Migration 0091

Arquivos: `atendimento/conhecimento/`

- [x] `obterContextoDoNegocio(tenantId)` numa leitura só, em cache, invalidado a cada edição
- [x] Pronto: editar invalida o cache (teste)

#### S1-C06-front · FAQ e dados fixos (BC-01, BC-11) — **Sonnet 5.5** · back + front · Depende: C11-back

- [x] CRUD da FAQ e dos dados fixos; seção Base nas configurações
- [x] Pronto: editar a base reflete na próxima resposta

#### S1-G01-back · Ligar/desligar o bot (CFG-02) — **Haiku 5.5** · back · Migration 0092

- [x] Chave geral e por canal; vale na hora
- [x] Pronto: desligar vale na hora (teste)

#### S1-G01-front · Chaves do bot — **Haiku 5.5** · front · Depende: S1-G01-back

- [x] Switch geral e por canal na seção Bot
- [x] Pronto: e2e

#### S1-G02 · Instruções em linguagem natural (CFG-04) — **Haiku 5.5** · back + front · Depende: C11-back

- [x] Editor com exemplos na tela; salva no contexto do C11
- [x] Pronto: com exemplos na tela

#### S1-G03 · Campos que o bot coleta (CFG-05) — **Sonnet 5.5** · back + front · Depende: S1-B06 · Migration 0100

- [x] Só campos liberados ao BOT; obrigatório ou opcional
- [x] Pronto: só aparecem campos liberados

#### S1-G04 · Tom e persona (RESP-01, 02) — **Haiku 5.5** · back + front · Depende: C11-back · Migration 0098

- [x] Nome do assistente, tom; aparece na conversa
- [x] Pronto: nome aparece na conversa

#### S1-G05-back · Horário e feriados (EQP-01) — **Sonnet 5.5** · back · Depende: C11-back · Migration 0099

- [x] Horário por dia, feriados, fuso da empresa; `haHumanoDisponivel(agora)`
- [x] Pronto: testes de fuso e feriado

#### S1-G05-front · Tela de horário — **Sonnet 5.5** · front · Depende: S1-G05-back

- [x] Grade semanal e lista de feriados
- [x] Pronto: e2e

#### S1-G06-back · Endpoint do simulador (TST-01) — **Sonnet 5.5** · back · Depende: S1-C01

- [x] Chama o orquestrador em modo teste
- [x] Pronto: não vai à Meta nem grava no CRM (teste)

#### S1-G06-front · Simulador nas Configurações — **Sonnet 5.5** · front · Depende: S1-G06-back

- [x] Conversa de teste com o bot, botão "recomeçar", custo estimado (C6 v2)
- [x] Pronto: e2e de uma rodada

#### S1-C13 · Conferir SEG-13 no provedor — **Sonnet 5.5** · pesquisa (sem código)

- [x] Confirmar na política do provedor que dados da API não treinam o modelo; Groq só com dados fictícios
- [x] Pronto: texto pronto para o termo, com links das fontes

#### S1-X01 · Investigar WhatsApp Coexistence — **Sonnet 5.5** · pesquisa (sem código)

- [x] Vale para número brasileiro? Exige Embedded Signup?
- [x] Pronto: resposta escrita para o dono decidir D-S1-1, com fontes

---

### 5.8 Bloco H — Canal não oficial (condicional)

Só entra se o dono aprovar D-S1-1 depois do S1-X01. Se entrar: **Opus 5.5**, back, segundo adaptador do C9 (`whatsapp_nao_oficial`) atrás de flag, sem templates nem janela de 24 h, sem disparo proativo; refazer a divisão de tarefas.
