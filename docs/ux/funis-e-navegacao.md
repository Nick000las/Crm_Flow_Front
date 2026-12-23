# Funis e navegação (S2-007 a S2-020): mapa técnico antes de implementar

> Estado em 10/12/2026, branch `Sprint2` nos dois repositórios. Documento de leitura: nada foi alterado no código.
> Fontes: `docs/sprint-2_1.md` (seções 4, 9, 10, Blocos 0B e 0C), docs de produto do back
> (`crm-oportunidades-e-pipelines.md`, `crm-quadro-comercial.md`, `crm-qualidade-e-produtividade.md`,
> `crm-forecast.md`, `kanban.md`), `.agents/skills/crm-module/references/pipelines-and-board.md`,
> `.agents/patterns/navigation-and-access.md` e o código real.
> Siglas: **B** = back (`Crm_Flow_Back`, em `src/modules/nucleo/...`), **F** = front (`src/modules/...`).
> Os cliques da seção 5 foram contados lendo o código; **não rodei o app nem o Playwright**.

## 0. Alertas antes de começar

1. **Há trabalho de outros agentes no working tree agora (não commitado).** Não duplicar:
   - Front, S2-020 em andamento: `src/modules/shell/components/nav-grupo.jsx`, `nav-item.jsx`,
     `src/modules/shell/lib/grupos-menu.js` (+ teste), `e2e/menu-grupos.spec.js`; modificados
     `src/lib/modules-registry.js` (campo `configuracao: true` nas páginas "Configurações" do CRM e do
     Atendimento), `app-shell.jsx` e `app-sidebar.jsx`.
   - Back, S2-A18 em andamento: `src/modules/nucleo/crm/constants/funis-modelos.js` (novo; chaves
     `crm.funis.limite` e `crm.funis.modelos`, os 5 modelos de fábrica) e o `export *` em `constants.js`.
     O leitor `#core/configuracao-tenant` citado nesse arquivo **ainda não existe** em `src/core`.
2. **O módulo "kanban-universal" só existe no back** (`src/modules/nucleo/kanban-universal`). No front o
   equivalente é `src/modules/kanban`. Os dois entram na decisão D-S2-8 (seção 4).
3. **S2-007 não está 100% limpo no front** (o critério é "busca não acha pipeline/status em texto visível").
   Sobras encontradas: `src/lib/tours.js:262` ("Quadro do Pipeline comercial") e `:404` ("Pipeline e
   automação"); `config-listas/secao-listas.jsx:114` ("Status do pipeline padrão");
   `config-pipelines/detalhe-pipeline.jsx:180` ("Pipeline renomeado…"), `:210` ("Novo status") e o aviso
   "Pipeline … excluído"; `config-pipelines/secao-pipelines.jsx` ("Pipeline … criado"). Os "Status" de
   `admin/` (status do tenant) e `atendimento/templates` (status de mensagem) são outro conceito e ficam.
4. A tela de Qualidade citada no plano **não existe com esse nome**: os dias para esfriar estão em
   Configurações → **Inatividade** (`config-inatividade/secao-inatividade.jsx`) **e também** na tabela de
   etapas de Configurações → Funis (coluna "Esfria após") e em Listas → Status. São 3 lugares de edição
   mais o campo ao criar etapa, e não 2 (ver S2-010).

## 1. Item por item: arquivos e o que já está pronto

Legenda de estado: PRONTO (commitado), EM ANDAMENTO (working tree de outro agente), A FAZER.

### S2-007 — nomes na tela (Funil/Etapa) — PRONTO no back e no front, com as sobras do alerta 3

- B (commit `bc46b06`): `crm/constants/{acoes,api-publica,campos,destino-oportunidade}.js`, schemas
  (`pipelines`, `oportunidades`, `forecast`, `inatividade`, `leads`, `leads-bulk`, `api-publica`,
  `destino-oportunidade`), `import.service.js`, migration `0097_rotulo_campo_etapa` (rótulo do campo
  `status` de "Status" para "Etapa", só onde ainda era exatamente "Status").
- F (commit `60a2db8`): textos em `config-pipelines/*`, `lib/pipelines.js`, quadro e ficha. Resta o alerta 3.

### S2-008 — criar funil por modelo; "Atendimento" vira "Pós-venda" — A FAZER (depende da A18)

- B: `crm/constants/pipelines.js` (`PIPELINES.NOME_ATENDIMENTO`, `STATUS_DE_VENDAS_NOVO`,
  `STATUS_DO_ATENDIMENTO`); `crm/services/pipelines.service.js` (`criarAtendimento`, `criarPipeline`,
  `reconciliarPipelines`); `crm/adapters/crm-pipelines.repository.js` (`inserirPipelineDentroDoLimite`,
  `inserirPipelineDeAtendimento`); `crm/schemas/pipelines.schema.js` (corpo hoje `{nome, tipo}`);
  `crm/controllers/pipelines.controller.js` (rota nova de leitura dos modelos); nova migration de nome
  (seção 3); `constants/funis-modelos.js` (A18, EM ANDAMENTO).
- F: `config-pipelines/pipeline-dialog.jsx` (hoje pede Nome + Tipo), `config-pipelines/secao-pipelines.jsx`,
  `api/pipelines.api.js` (`criarPipeline`), `hooks/use-pipelines.js`, `constants.js` (`ROTULOS_TIPO_PIPELINE`,
  `LIMITE_PIPELINES`), textos de `lib/pipelines.js`.
- Já pronto: só os dados de fábrica dos modelos (A18, não commitado). Nada de tela nem de rota.
- Achados do código:
  - `inserirPipelineDentroDoLimite` insere as etapas **sem `default_probability`**; quem decide é o trigger
    `crm_option_probabilidade_padrao` (migration 0048), por **chave** (`novo`=10, `em_contato`=20, …, resto=10).
    Um modelo com 50/70% por etapa só funciona se o insert passar a gravar a probabilidade (o trigger respeita
    valor informado em etapa aberta).
  - Os modelos da A18 têm **nome** de etapa, mas não **chave**; o service precisa derivar a chave (slug +
    `chaveUnica` de `listas.service.js`). Atenção ao risco da seção 6, item 5 (chave igual à do funil padrão).
  - `reconciliarPipelines` só cria "Atendimento" se não existir nenhum pipeline do tipo `service`; trocar a
    constante afeta só tenants novos.

### S2-009 — editor de funil único — A FAZER

- F (grosso do trabalho): novo `components/funil-editor/` (abas Etapas, Cartão, Automações, Acesso);
  `pages/quadro-page.jsx` (lápis ao lado do seletor, hoje há o botão "Configurar etapas" que leva a
  Configurações); `config-pipelines/secao-pipelines.jsx` e `detalhe-pipeline.jsx` (passam a hospedar o mesmo
  componente); reaproveitar `config-listas/{tabela-opcoes,linha-opcao,opcao-dialog,excluir-opcao-dialog}.jsx`,
  `hooks/use-pipelines.js` (`useReordenarStatus`), `hooks/use-listas.js`, `lib/pipelines.js`,
  `VisibilidadeDoPipeline` (já existe em `detalhe-pipeline.jsx`).
- B: pouco, mas com três pontos que o plano não vê (seção 6): dias para esfriar não vêm no payload das
  etapas (`crm-options.repository.js` linha 32, `RETORNO_OPCAO_SQL`); regra "campo obrigatório para entrar na
  etapa" é por chave e do tenant (`regras.service.js`, `normalizarRegra`); "Mover negócios para…" não tem
  endpoint.
- Já pronto: `PUT /crm/configuracoes/pipelines/:id/status/:opcaoId` (nome, cor, categoria, ativo,
  `probabilidadePadrao`, `staleDays`), `PUT .../status/ordem`, `visivelOperador`, 409 ao excluir etapa em uso
  e `usos` por etapa no `GET`. A reordenação por arraste já existe em `TabelaOpcoes`.

### S2-010 — dias para esfriar e probabilidade num lugar só — A FAZER (depende da 009)

- B: `crm/services/inatividade.service.js` (`salvarInatividade`), `crm/adapters/crm-inatividade.repository.js`
  (`definirDiasPorStatus`, SQL direto), `crm/services/listas.service.js` (`atualizarOpcao`,
  `validarDiasParaEsfriar`, `exigirFlagDosDias`, `validarProbabilidadePadrao`),
  `crm/adapters/crm-options.repository.js` (`atualizarOpcao`), `crm/controllers/inatividade.controller.js`,
  `crm/adapters/crm-forecast.repository.js` (chave de cache por `max(updated_at)` das etapas).
- F: `config-inatividade/secao-inatividade.jsx` (vira leitura + link "Editar no funil"; mantém o liga/desliga e
  as notificações), `config-listas/linha-opcao.jsx` e `opcao-dialog.jsx` (coluna "Esfria após" e campo de
  probabilidade saem de Listas e Funis e vão para a aba Etapas), `lib/inatividade.js`, `hooks/use-inatividade.js`,
  `components/forecast/*` (hoje não edita probabilidade; o plano diz "Forecast faz o mesmo", não achei edição
  de probabilidade lá, só leitura).
- Detalhe na seção 3.

### S2-011 — pós-venda configurado no funil de origem — A FAZER (depende da 009)

- F: `config-pipelines/automacao-form.jsx` (hoje montado só em funil tipo Atendimento, no destino),
  `lib/pipelines.js` (`origensDaAutomacao`, `resumoDaAutomacao`, `payloadDaAutomacao`), aba Automações do editor,
  bloco "Recebe negócios de: Vendas" no destino.
- B: nenhum arquivo (o plano diz "mesmo back"). O contrato é do **destino**: `PUT /crm/configuracoes/pipelines/
:destinoId` com `automacao.origemId`. Cuidado: o modelo de dados é 1 origem por destino, mas **N destinos
  podem apontar para a mesma origem** (`pipelines.service.js`, `validarAutomacao` não impede). A tela na origem
  precisa lidar com "já existe outro destino ligado a esta origem" (criaria dois cards no ganho).

### S2-012 — CRM → Negócios, Quadro | Lista — FEITO (front e back), com as pendências da seção 4

> Entregue: `GET /crm/oportunidades` (back), `pages/negocios-page.jsx` em `/crm/negocios` com `?visao=` e
> `?pipeline=`, item "Negócios" no grupo CRM (1 clique do menu ao quadro) e as rotas antigas
> redirecionando. Os itens abaixo são o plano original.

- F: `lib/modules-registry.js` (nova página), `rotas.js` (`ROTAS_CRM.quadro`, novo `NEGOCIOS`),
  `routes/(app)/app.routes.jsx`, `pages/quadro-page.jsx`, `pages/funil-entrada-page.jsx`, `pages/leads-page.jsx`
  (botão "Ver funil"), `lib/notificacoes.js`, `lib/tours.js` e `tours.test.js`, `kanban/lib/board-modo.js`,
  `dashboard/hooks/use-quadros-do-dashboard.js`, `e2e/pwa.spec.js:1311`; página nova `pages/negocios-page.jsx`
  com alternância Quadro | Lista.
- B: a **lista de oportunidades não existe** (`crm-oportunidades-e-pipelines.md`, "Fica de fora": "Lista e
  export de oportunidades"). Precisa de rota nova em `crm/controllers/oportunidades.controller.js`, um
  `crm-oportunidades.repository.js` com listagem paginada que reaproveite `lead-filter.service.js`/views, e
  schema. Não toca kanban-universal.
- Rotas: seção 2.

### S2-013 — card abre o negócio (painel lateral) — A FAZER (depende da 012)

- F: `pages/quadro-page.jsx` (`abrirCard` hoje navega para `.../leads/:leadId` com `state.aba =
OPORTUNIDADES`), novo `components/negocio/painel-negocio.jsx`, `components/lead-sheet.jsx` (resumo da
  pessoa, "Abrir ficha completa"), `hooks/use-quadro.js` (atualização do card ao editar), `rotas.js`.
- B: **não há `GET /crm/oportunidades/:id`** (só `PUT`, `PATCH .../status` e ações). Dá para compor com
  `GET /crm/leads/:id/oportunidades`, mas "histórico" e "próxima tarefa" são **por pessoa**
  (`historico.service.js`, `atividades.service.js` não têm vínculo com a oportunidade). Opções: endpoint novo
  `GET /crm/oportunidades/:id` (recomendado) ou aceitar histórico da pessoa. Já existe, e é morto no front,
  `rotaFicha: /crm/oportunidades/${id}` em `quadro-comercial.service.js:550`: o front não tem essa rota. Use-a
  como link profundo do painel.

### S2-014 — Ganhou e Perdeu em um gesto — FEITO no front e no back (chave `categoriaDaEtapa`)

- F: `pages/quadro-page.jsx` (faixas no `DragOverlay`/`DndContext`), `components/quadro/coluna-quadro.jsx`
  (esconder colunas de categoria ganho/perdido), novo filtro "Ganhos / Perdidos", `campos-obrigatorios-dialog.jsx`
  (motivo), painel do S2-013.
- B: nenhuma mudança necessária. `GET /colunas` já devolve `categoria` e `ativa` por coluna
  (`quadro-comercial.service.js:219-233`), `mover` já aceita `campos` (motivo) e `filtros` é um objeto aberto
  repassado ao provedor do CRM. Ou seja, o filtro "Ganhos/Perdidos" no servidor pode ser uma chave nova de
  filtro **do CRM** sem alterar kanban-universal. Ver seção 6 sobre "mais de uma etapa ganha/perdida".

### S2-015 — mover negócio para outro funil — A FAZER (depende da 009)

- B (trabalho real, perfil Opus): `crm/services/oportunidades.service.js` (hoje `mudarStatusDaOportunidade`
  carrega as etapas de `atual.pipeline_id`; não há como trocar de funil), `oportunidade-transicao.service.js`,
  `crm/adapters/crm-oportunidades.repository.js` (recalcula oportunidade principal e ciclo),
  `crm/constants/oportunidades.js` (novo evento no outbox `crm_event`), `quadro-eventos.service.js` (avisar os
  dois quadros), `visibilidade-pipeline.service.js` (operador não move para funil oculto), `historico.service.js`
  ("Movido de Vendas para Pós-venda"), `controllers/oportunidades.controller.js`, schema, `forecast`.
  Efeitos de negócio: "Cliente" = venda ganha **em funil de Vendas**; mover uma venda ganha para Pós-venda muda o
  ciclo da pessoa. O pós-venda automático é idempotente por venda de origem; mover não pode recriá-lo.
- F: `components/quadro/card-quadro.jsx` (`MenuMover`), painel do S2-013, `hooks/use-quadro.js`
  (`useMoverCard` mexe no cache de um quadro; agora são dois), `lib/quadro.js`.
- Detalhe de cliques na seção 6.

### S2-016 — etapa Entrada opcional — A FAZER (depende da 009)

- B: nova coluna/flag em `crm_pipeline` (migration), `pipelines.service.js`, `destino-oportunidade.service.js`
  e `assistente.service.js` (destino das oportunidades do bot), `oportunidades.service.js`
  (`criarLeadComOportunidade`, `destino`), `api-publica.service.js`, criação de lead por formulário/WhatsApp.
  Decisão aberta: "descartar" = arquivar ou perder? (o plano não diz).
- F: coluna Entrada no quadro com Aceitar/Descartar, aba Etapas do editor.

### S2-017 — limite de funis pelo plano — A FAZER (depende da A18)

- B: `PIPELINES.LIMITE_POR_TENANT` (`constants/pipelines.js`, comentário "vai mudar"), usado em
  `pipelines.service.js` (`criarPipeline`, mensagem de erro com "Vendas e Atendimento"); ler `crm.funis.limite`.
- F: `constants.js` `LIMITE_PIPELINES = 5` e `MOTIVO_LIMITE` em `secao-pipelines.jsx`. O `GET
/crm/configuracoes/pipelines` devolve um array (sem lugar para o limite): usar a rota de modelos da S2-008
  (`{limite, modelos}`) para não quebrar o contrato.

### S2-018 — duplicar funil — A FAZER (depende da 009)

- B: `pipelines.service.js` (`duplicarPipeline`), `crm-pipelines.repository.js`, rota `POST
.../pipelines/:id/duplicar`, respeita o limite. Copiar: etapas (nome, cor, categoria, probabilidade, dias),
  automação, `visivelOperador`. **Não** dá para copiar regras de campo nem layout do cartão: ambos são do
  tenant e não do funil (seção 6).
- F: ação no editor/lista de funis.

### S2-019 — menu lateral recolhível, escolha por usuário — PRONTO no back e no front

- B (commit `f6fed38`): migration `0101_usuario_preferencias` (coluna JSONB em `usuarios`),
  `src/core/auth/login/{controllers,services,repositories,schemas}/preferencias.*`, rotas `GET`/`PUT
/auth/preferencias` em `src/api/routes/auth.routes.js`. Formato `{ menu: { recolhido, gruposAbertos } }`
  (`gruposAbertos`: até 30 chaves de até 40 caracteres).
- F (commit `60a2db8`): `shell/hooks/use-preferencias-menu.js`, `shell/lib/preferencias-menu.js`,
  `shell/api/preferencias.api.js`, atalho `[` (`lib/keyboard-shortcuts.js`), gaveta móvel em `app-shell.jsx`.
  A camada para os grupos (`gruposAbertos`, `definirGruposAbertos`) já está pronta e sem uso comercial.

### S2-020 — seções do módulo dentro do menu — EM ANDAMENTO (working tree do front)

- F: `shell/components/nav-grupo.jsx`, `nav-item.jsx`, `shell/lib/grupos-menu.js` (`ehGrupo`, `separarPaginas`,
  `secaoAtiva`, `grupoAtivo`, `estaAberto`, `rotuloConfigurar`), `app-sidebar.jsx`, `lib/modules-registry.js`,
  `e2e/menu-grupos.spec.js`.
- B: nenhum arquivo novo; usa as preferências do S2-019.
- Falta confirmar (não verifiquei o código novo a fundo): lista flutuante ao passar o mouse com o menu
  recolhido; grupo da tela atual sempre aberto; "Configurar <módulo>" no fim do grupo; comportamento na gaveta
  móvel. Hoje (código commitado) os módulos aparecem como cabeçalho fixo com as páginas sempre visíveis, e,
  recolhido, o ícone do módulo leva só à raiz do módulo.

## 2. Rotas que mudam e como a rota antiga continua funcionando

Hoje (`routes/(app)/app.routes.jsx`, `rotas.js`):

| Rota atual                                                                        | O que é                                                                                       |
| --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `/kanban/pipeline/:quadroRef` e `.../leads/:leadId`                               | quadro comercial (filho do `KanbanLayout`; o socket vem pelo `Outlet`)                        |
| `/crm/funil`                                                                      | redireciona para o quadro do funil principal (`funil-entrada-page.jsx`); **não está no menu** |
| `/crm` e `/crm/leads/:leadId`                                                     | lista de pessoas e ficha em Sheet                                                             |
| `/crm/configuracoes/:secao?` (`pipelines`, `inatividade`, `listas`…)              | configurações do CRM; `?pipeline=<id>` escolhe o funil                                        |
| `/crm/forecast`, `/crm/formularios`, `/crm/importar`, `/crm/campos` (redireciona) | demais páginas                                                                                |
| `/crm/oportunidades/:id`                                                          | **não existe** no front, mas é o `rotaFicha` que o back publica                               |

Proposta (nenhuma rota some; só se acrescentam e se redirecionam):

| Rota nova                                                         | Uso                                                                 | Como a antiga continua                                                                                                                                               |
| ----------------------------------------------------------------- | ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/crm/negocios`                                                   | Negócios (S2-012), abre no funil principal                          | `/crm/funil` vira `<Navigate replace to="/crm/negocios">`                                                                                                            |
| `/crm/negocios/:funilId` e `/crm/negocios/:funilId/leads/:leadId` | quadro do funil e ficha por cima                                    | `/kanban/pipeline/:quadroRef[/leads/:leadId]` vira `<Navigate>` para o equivalente, **preservando `search` e `state`** (o foco ao fechar e `?busca=` dependem deles) |
| `/crm/negocios/:funilId/oportunidades/:id`                        | painel do negócio (S2-013)                                          | substitui o `.../leads/:leadId` aberto a partir do card; o antigo continua válido para quem vem da lista de pessoas                                                  |
| `?editar=funil` (parâmetro, não rota)                             | abre o editor (S2-009) sobre o quadro e sobre Configurações → Funis | `/crm/configuracoes/pipelines?pipeline=<id>` continua; o `?pipeline=` passa a abrir o mesmo editor                                                                   |
| `/crm/oportunidades/:id`                                          | link profundo do negócio                                            | novo; resolve para a rota acima                                                                                                                                      |
| `?visao=lista`                                                    | alternância Quadro \| Lista                                         | —                                                                                                                                                                    |

Decisões e efeitos:

- Manter `/crm` como a lista de **Pessoas**. Muita coisa aponta para ele (`ROTAS_CRM.LISTA`, notificação
  `/crm/leads`, tours, e2e). Só o rótulo da página `leads` no registry muda ("Pessoas").
- `ROTAS_CRM.quadro(id)` passa a devolver `/crm/negocios/<id>`: **uma troca** corrige `leads-page.jsx`,
  `quadro-page.jsx` (recentes e troca de funil), `funil-entrada-page.jsx` e `lib/notificacoes.js`
  (`destinoCrm`).
- **Notificações já gravadas** guardam `dados.rota = '/kanban/pipeline'` + `pipelineId`
  (`crm/constants/oportunidades.js:182` no back). O front as traduz em `destinoCrm`; como a tradução usa
  `ROTAS_CRM.quadro`, as antigas e as novas funcionam. **Não mudar a constante do back**: ela é dado
  persistido.
- Destinos recentes (`recordRecentDestination`, `localStorage`, `path: /kanban/pipeline/<id>`) e a paleta ⌘K
  continuam abrindo por causa do redirecionamento.
- `lib/modules-registry.js`: tirar `ativoEm: ['/kanban/pipeline']` da página "Quadros disponíveis" só **depois**
  de existir o redirecionamento; `shell/lib/grupos-menu.test.js` (linhas 41 e 79) e `lib/tours.js:871` +
  `tours.test.js:41-42` também citam o caminho antigo.
- Socket: o quadro precisa continuar dentro de `KanbanRealtimeProvider`. Em `/crm/negocios` isso se resolve
  **reutilizando** `KanbanLayout` como elemento-pai da rota (sem editar o módulo Kanban). Ver D-S2-8.
- Os nomes de rota do back (`/kanban/quadros/crm_oportunidades/:quadroRef/...`, `/crm/configuracoes/pipelines`,
  `/crm/configuracoes/inatividade`) **não mudam** (decisão 07/12: "código e API não mudam").

## 3. Migração de dados

### S2-008 — "Atendimento" vira "Pós-venda" nos tenants que não renomearam

O que existe: `crm_pipeline.name` (varchar, **sem unicidade de nome**, só `uq_crm_pipeline_padrao`) e
`type = 'service'`. O reconcile cria o pipeline com `PIPELINES.NOME_ATENDIMENTO` apenas se o tenant não tem
nenhum `service`. Não há marca de "nome de fábrica": é preciso inferir.

Migration (padrão da `0097_rotulo_campo_etapa`; número: o próximo livre na faixa do desenvolvedor, a conferir em
`prisma/migrations`, hoje a última é `0105`):

```sql
UPDATE modulo_crm.crm_pipeline p
SET name = 'Pós-venda'
WHERE p.type = 'service'
  AND p.name = 'Atendimento'          -- igualdade exata e com maiúscula: quem escreveu "atendimento" ou "Atendimento 2" mantém
  AND NOT EXISTS (                    -- não gerar dois com o mesmo nome no tenant
        SELECT 1 FROM modulo_crm.crm_pipeline o
        WHERE o.tenant_id = p.tenant_id AND o.id <> p.id AND o.name = 'Pós-venda');
```

Garantias:

- Só toca o nome; chave, tipo, etapas, automação, oportunidades e `position` ficam. Nada referencia pipeline por
  nome no código (a única ocorrência é a constante de criação). Notificações e oportunidades usam `id`.
- Idempotente (depois de rodar, nenhuma linha casa).
- **Limite honesto:** não dá para distinguir "nunca renomeou" de "renomeou para o mesmo nome". `updated_at`
  não ajuda: o trigger `trg_crm_pipeline_updated_at` muda a data em qualquer edição (ligar a automação, trocar a
  visibilidade), e a migration 0097 também preferiu não mexer em `updated_at`. Quem manteve "Atendimento" de
  propósito será renomeado; aceitar e avisar no release note, ou excluir da migration quem tem a automação ligada
  (decisão do dono do produto; a versão acima renomeia todos).
- Rodar em staging com cópia e conferir: `SELECT tenant_id, count(*) ... WHERE name='Pós-venda' GROUP BY 1
HAVING count(*)>1` deve vir vazio. **Não rodar contra o banco do `.env` (Neon real) sem o dono autorizar.**
- Trocar também `NOME_ATENDIMENTO` (tenants novos), os testes que o citam (`pipelines.db.test.js`,
  `pipelines.service.test.js`, `crm.routes.test.js` e e2e do front; fazer `grep -rn "Atendimento"`), os docs
  `docs/produto/crm-*.md` e `ROTULOS_TIPO_PIPELINE` do front (o **tipo** continua "Atendimento" no banco; a tela
  descreve pelo efeito do modelo, não pelo nome do tipo).
- Nome do módulo "Atendimento" (bot) e do funil de mesmo nome se confundem no menu: razão a mais para o rename.

### S2-010 — dias para esfriar e probabilidade num só service

Fato central: **os dois valores já moram numa única coluna cada** em `modulo_crm.crm_option`:
`stale_days` (migration 0023, 1 a 365, só `kind='status'` e `category='aberto'`) e `default_probability`
(migration 0048, 0 a 100, ganho=100 e perdido=0 forçados pelo trigger). Logo **não há dado para migrar**; o
risco está em **caminhos de escrita**, não em tabelas.

Hoje existem dois caminhos de escrita dos dias:

1. `PUT /crm/configuracoes/inatividade?pipelineId=` → `inatividade.service.salvarInatividade` →
   `definirDiasPorStatus` (SQL `UPDATE ... FROM unnest`, por chave; valida chave e categoria; flag no nível da rota).
2. `PUT /crm/configuracoes/pipelines/:id/status/:opcaoId` com `staleDays` → `listas.service.atualizarOpcao`
   (exige a flag `crm.inatividade` via `exigirFlagDosDias`; invalida o schema de campos).
   E a probabilidade só pelo caminho 2 (`probabilidadePadrao`; o repositório usa `COALESCE`, então não dá para
   limpá-la, só trocar).

Como unificar sem perder valor:

1. Criar **um** service, por exemplo `definirParametrosDaEtapa(tenantId, pipelineId, opcaoId, {staleDays,
probabilidadePadrao})`, que valida (categoria aberta, 1 a 365, 0 a 100, fixas de ganho/perdido), checa a
   flag uma vez, grava num `UPDATE` só e invalida o que precisa. `atualizarOpcao` e `salvarInatividade` passam a
   **chamá-lo** (a rota antiga continua com o mesmo contrato, como pede o item).
2. Escrever **só campos presentes** (PUT parcial): hoje `staleDays` ausente = não mexe
   (`WHEN ${mudaDias} THEN ... ELSE stale_days`) e `null` = desliga. O editor **não pode** enviar `staleDays:
null` por padrão para etapas que não alterou; o front já evita isso só quando o tenant não tem a flag
   (`opcao-dialog.jsx`, `comDias`).
3. Testes que garantem o "nada se perde": (a) snapshot de `stale_days` e `default_probability` de todas as etapas
   antes e depois de salvar a aba Etapas sem editar nada → iguais; (b) a rota antiga e o novo service gravam a
   mesma linha (o teste que o item pede); (c) salvar o nome de uma etapa não zera os dias; (d) mudar a categoria
   de aberto para ganho: o trigger força 100 e os dias ficam órfãos; decidir se o service limpa `stale_days`
   (hoje `chk_crm_option_stale_days_status` só exige `kind='status'`, e o cálculo ignora etapa fechada).
4. Cache do forecast: a chave usa `max(o.updated_at)` das etapas (`crm-forecast.repository.js:287`), e as duas
   rotas já fazem `updated_at = now()`. O service único precisa manter isso.
5. Backfill: **nenhum**. Pipeline criado por modelo (S2-008) passa a gravar os dois valores no insert
   (`inserirPipelineDentroDoLimite` hoje só grava `stale_days`).
6. Front: `GET .../pipelines` **não traz `staleDays`** nas etapas (a resposta traz `probabilidadePadrao`); o
   comentário "B3: a resposta não traz staleDays" em `hooks/use-listas.js:66` confirma que os dias vêm do `GET
/crm/configuracoes/inatividade`. Para o editor ler tudo numa chamada, acrescentar `stale_days AS "staleDays"`
   em `RETORNO_OPCAO_SQL` (aditivo, não quebra contrato) em vez de fazer duas queries por funil.

## 4. O que toca em kanban-universal (D-S2-8): lista para combinar, sem propor alteração

Regra desta entrega: **o módulo kanban-universal (back) e o `src/modules/kanban` (front) não são alterados por
este plano.** O que segue é o que o desenvolvedor do Kanban precisa saber, com o risco.

| #   | Ponto                                                                                                        | Onde                                                                                                                                                                                                                                                                                                    | O que seria preciso                                                                                                                                                                                                                                         | Risco                                                                                                                |
| --- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| 1   | Os quadros de funil aparecem na galeria do Kanban                                                            | B: `kanban-universal/services/quadro-entidade.service.js` (`listarQuadrosDeEntidade`, alimenta `GET /kanban/boards`); F: `kanban/lib/board-modo.js` (`ROTA_POR_TIPO.crm_oportunidades`, `quadrosDaGaleria`) usado por `use-available-boards.js` **e** por `dashboard/hooks/use-quadros-do-dashboard.js` | Esconder `boardType === 'crm_oportunidades'` da galeria (S2-012: "não aparece misturado"), ou deixá-lo com atalho para o CRM. Mexe em lib do Kanban e no contrato do provedor (`#core/quadros/registro.js`, `core/types/module.js`) se for flag de provedor | Alto: o dashboard usa a mesma função; esconder lá some o card do dashboard. Quem é dono do arquivo é o dev do Kanban |
| 2   | Rota do quadro vive em `/kanban/pipeline` e o menu "Kanban" a marca ativa                                    | F: `lib/modules-registry.js` (`ativoEm`), `kanban/lib/board-modo.js`                                                                                                                                                                                                                                    | Só redirecionar; não editar o módulo                                                                                                                                                                                                                        | Baixo, se o redirecionamento existir antes                                                                           |
| 3   | Socket e layout: `KanbanLayout`/`KanbanRealtimeProvider`/`use-kanban-events` fornecem o socket pelo `Outlet` | F: `kanban/pages/kanban-layout.jsx`, `components/kanban-realtime-provider.jsx`, `hooks/use-kanban-events.js`; B: namespace `/kanban`, eventos `quadro:watch`/`quadro:changed`                                                                                                                           | **Só reutilizar**: elemento-pai da rota `/crm/negocios`. Se o dev do Kanban refatorar o layout ou o `Outlet context`, o quadro do CRM quebra                                                                                                                | Médio. Pedir ao dev do Kanban um contrato estável (`useOutletContext().socket`) ou um provider público               |
| 4   | Estilo: `KanbanLayout` importa `kanban.css` e mostra `KanbanConnectionStatus`                                | F: `kanban/pages/kanban.css`                                                                                                                                                                                                                                                                            | Nenhuma ação; só saber que o CRM herda                                                                                                                                                                                                                      | Baixo                                                                                                                |
| 5   | Contrato HTTP do quadro de entidade                                                                          | B: `/kanban/quadros/:boardType/:quadroRef/{colunas,cards/busca,cards/por-ids,resumo,cards,cards/:id/acoes,cards/:id/mover}`; `schemas/quadro.schema.js` (`.strict()`)                                                                                                                                   | **Nada**: `colunas` já traz `categoria` e `ativa`; `mover` aceita `campos`; `filtros` é objeto aberto repassado ao provedor. Faixas Ganhou/Perdeu e filtro Ganhos/Perdidos cabem no provedor do CRM (`crm/services/quadro-comercial.service.js`)            | Baixo. Se alguém quiser `GET /colunas?filtro=` ou novo campo no corpo, aí sim muda o schema estrito do Kanban        |
| 6   | Dependência de flags                                                                                         | `kanban_universal.quadros_entidade` além de `crm.quadro_comercial`                                                                                                                                                                                                                                      | Hoje o quadro do CRM exige a flag do Kanban. Se Negócios virar o centro do CRM, tenant sem Kanban contratado pode perder o quadro. **Não verifiquei** se a rota do Kanban também exige o módulo Kanban contratado                                           | A confirmar com o dev do Kanban                                                                                      |
| 7   | Eventos do outbox                                                                                            | B: `crm_event` e `quadro-eventos.service.js` (consumidor `quadro`)                                                                                                                                                                                                                                      | Mover entre funis (S2-015) precisa de evento que avise os dois quadros: vive no CRM, mas o despacho passa pelo motor do Kanban (`kanban-universal/services/quadro-eventos.service.js`)                                                                      | Médio: confirmar que o motor despacha por `quadroRef` do evento e não assume um quadro por card                      |
| 8   | Notificação `rota: '/kanban/pipeline'` persistida                                                            | B: `crm/constants/oportunidades.js:182`                                                                                                                                                                                                                                                                 | Nada no Kanban; é do CRM                                                                                                                                                                                                                                    | Baixo (ver seção 2)                                                                                                  |

Pergunta objetiva para o dev do Kanban (D-S2-8): (a) quem filtra a galeria; (b) contrato estável do socket; (c)
se o despacho de eventos suporta card trocar de quadro; (d) se o módulo Kanban precisa estar contratado para o
quadro de entidade abrir.

### Pendências com o dev do Kanban (registradas na entrega da S2-012)

Nada em `src/modules/kanban` nem em `kanban-universal` (front ou back) foi alterado pela S2-012. O que
ficou como estava, e o que o dev do Kanban precisa decidir:

| #   | Pendência                                                                                                                       | Comportamento mantido hoje                                                                                                                                                                                                                                                               |
| --- | ------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P1  | Esconder os quadros de funil da galeria `/kanban` (ou deixá-los só como atalho para Negócios)                                   | A galeria continua listando os quadros de funil como antes (`board-modo.js` `quadrosDaGaleria`, `use-available-boards.js`; back `listarQuadrosDeEntidade`). O dashboard usa a mesma função                                                                                               |
| P2  | `board-modo.js` `ROTA_POR_TIPO.crm_oportunidades` ainda monta `/kanban/pipeline/<ref>`                                          | Funciona: a rota antiga redireciona para `/crm/negocios?pipeline=<ref>` (um salto a mais). Trocar o destino exige mexer em `board-modo.js` e `board-modo.test.js` (espera o caminho antigo)                                                                                              |
| P3  | Negócios fica dentro do `KanbanLayout` (socket pelo `Outlet`, `kanban.css`, `KanbanConnectionStatus`)                           | Só reaproveitado como pai da rota. A visão Lista não usa o socket, mas mostra o status de conexão do Kanban. Se o layout mudar o `Outlet context`, o Quadro de Negócios quebra                                                                                                           |
| P4  | O quadro exige `kanban_universal.quadros_entidade` além de `crm.quadro_comercial`; a Lista não                                  | Tenant sem o Kanban contratado abre a Lista, mas o Quadro responde 403/404 (cai em "Quadro indisponível"). Decidir se o quadro de entidade pode abrir sem o módulo                                                                                                                       |
| P5  | Evento de card trocando de quadro (S2-015) passa pelo despacho do Kanban                                                        | Inalterado                                                                                                                                                                                                                                                                               |
| P6  | A galeria do Kanban (`/kanban`) ainda pode abrir quadros de funil (P1) por rotas que o CRM não controla                         | S2-014 vive só em Negócios: lá ganho e perda são faixas e o quadro só tem etapas abertas. Quem abrir o funil por outro caminho do Kanban (se houver) vê todas as etapas como colunas e não tem as faixas; o redirecionamento de `/kanban/pipeline/*` leva a Negócios                     |
| P7  | O Kanban não tem alça de arraste nem salto de destino por teclado nos cards                                                     | O CRM implementou os dois em `components/quadro/` (`AlcaDoCard`, `teclado-do-quadro.js`, lógica pura em `lib/ganhou-perdeu.js`). Se o dev do Kanban quiser o mesmo comportamento, o padrão está pronto para extrair; nada em `src/modules/kanban` foi tocado                             |
| P8  | Card além da 1ª página da coluna não é destacado por "Ver no quadro" (S2-006, F1 de [fluxo-crm-quadro.md](fluxo-crm-quadro.md)) | O quadro abre no funil certo; o card só é focado se estiver entre os 50 já carregados. Inserir o card pedido via `cards/por-ids` (contrato atual) resolve no CRM; se a solução pedir a posição do card na coluna ou um cursor até ele, é campo novo no schema estrito do quadro (Kanban) |

## 5. Medida atual, em cliques, das jornadas de M0 (seção 10 do plano)

Método: leitura do código; "clique" inclui abrir cada seletor (o `SelectSimples` custom precisa de 2 cliques:
abrir e escolher; o `NativeSelect` do funil no quadro também). Digitação e rolagem não contam. "Gesto" = arrastar.

| Jornada de M0                                         | Meta                                      | Medida atual (caminho)                                                                                                                                                                                                                                                                                                                                                   | Observação                                                                                                                                                                                                                                                                   |
| ----------------------------------------------------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Criar lead (pessoa + oportunidade) a partir do quadro | até 3 cliques e 20 s                      | **3 cliques + digitação**: "Adicionar em <coluna>" (1), aba "Novo lead" (2, abre em "Lead existente"), "Criar" (3). Duplicidade: +1 ou +2                                                                                                                                                                                                                                | O formulário mostra **todos** os campos visíveis da pessoa (`camposDaPessoaNova` só tira `status` e `dataConversao`), não 3 a 5. Os 20 s dependem de quantos campos o tenant exige. A partir da ficha: "Novo lead" (1) + Salvar (2), cai no funil padrão, sem escolher funil |
| Mover oportunidade de etapa                           | 1 gesto; popup só se a etapa exigir campo | **1 gesto** (arrastar) ou **2 cliques** ("Mover para…" no card). Etapa com campo obrigatório: + diálogo "Falta preencher" (campos + 1 de confirmação)                                                                                                                                                                                                                    | Já cumpre. Em toque, só o menu "Mover para…" está sempre visível; não há `TouchSensor`/`touch-action` configurado, então o arraste no celular não foi avaliado                                                                                                               |
| Ver e editar a pessoa a partir do card                | sem sair do quadro                        | **5 cliques** para editar e fechar: card (1) → ficha em Sheet por cima do quadro, na aba Oportunidades (`state.aba`) → aba "Dados" (2) → "Editar" (3) → "Salvar" (4) → fechar (5; Esc também fecha). Para só ver: 1 clique                                                                                                                                               | Já fica no quadro (rota filha com `baseDoLead`, foco volta ao card). Mas abre a **pessoa**, não o negócio (S2-013)                                                                                                                                                           |
| Ir da ficha ao quadro e do quadro à ficha             | link nos dois sentidos                    | Quadro → ficha: **1 clique**. Ficha → quadro: **sem link direto**; da lista é "Ver funil" (`leads-page.jsx`), que abre só o **funil principal** e não o card; depois é buscar o nome                                                                                                                                                                                     | Contradiz "caminho de volta sempre visível". Quando a ficha foi aberta do quadro, fechar volta ao ponto certo (1 clique)                                                                                                                                                     |
| Marcar ganho ou perdido com motivo                    | até 2 cliques                             | **Ganho**: 1 gesto até a coluna Ganho. **Perdido**: 1 gesto + motivo (select, 2 cliques) + confirmar (1) = **1 gesto + 3 cliques**. Pela ficha: card (1) + "Mudar status" (2) + etapa (3, 4) + motivo (5, 6) + "Mudar etapa" (7) = **7 cliques**                                                                                                                         | A regra "motivo obrigatório em Perdido" vem ligada de fábrica (`crm.regras`)                                                                                                                                                                                                 |
| Achar uma oportunidade pelo nome                      | até 5 s                                   | Busca no quadro: **1 clique + digitação**; filtra na URL com debounce de 300 ms + 1 requisição. Em outro funil: troca de funil (2 cliques) antes                                                                                                                                                                                                                         | Busca é **por funil**; não há busca de oportunidades entre funis, nem lista de oportunidades. Não verifiquei se o ⌘K acha pessoas                                                                                                                                            |
| Criar um funil a partir de um modelo                  | até 1 min e 4 cliques                     | **Não existe modelo.** Funil vazio: menu Configurações (1) → seção Funis (2) → "Novo funil" (3) → tipo (4, 5) → "Criar funil" (6) = **6 cliques** e nasce só com Novo/Ganho/Perdido (ou 4 etapas se for Atendimento). Montar um funil de clínica (+4 etapas): cada etapa é "Novo status" + categoria (2) + criar ≈ 5 cliques, **~20 a mais**, mais arrastar para ordenar |                                                                                                                                                                                                                                                                              |
| Adicionar ou renomear etapa                           | até 3 cliques, sem sair do quadro         | Do quadro: "Configurar etapas" (1, **troca de tela**) → Novo status (2) → categoria (3, 4) → Criar (5) = **5 cliques**. Renomear: link (1) → editar (2) → salvar (3) = **3 cliques, mas sai do quadro**. Via menu: Configurações (1) → Funis (2) → aba do funil (3) → …                                                                                                  |                                                                                                                                                                                                                                                                              |
| Mover um negócio para outro funil                     | até 3 cliques                             | **Impossível hoje** (`mudarStatusDaOportunidade` só aceita etapa do mesmo funil). Contorno: ficha → aba Oportunidades → "Nova oportunidade" (escolhe funil e etapa) → arquivar a antiga: ≥ 10 cliques e perde o histórico                                                                                                                                                |                                                                                                                                                                                                                                                                              |
| Configurar o pós-venda automático                     | sozinho, na 1ª tentativa                  | Configurações (1) → Funis (2) → aba do funil de destino (3) → liga (4) → origem (5, 6) → etapa inicial (7, 8) → responsável (9, 10) → Salvar (11) = **~11 cliques**, no **destino**                                                                                                                                                                                      | Medir "sozinho" só com pessoa                                                                                                                                                                                                                                                |
| Achar onde mudar os dias para esfriar                 | até 30 s, existe um lugar só              | **Três lugares**: Configurações → Inatividade, Configurações → Funis (coluna "Esfria após") e Listas → Status (funil padrão), mais o campo ao criar etapa                                                                                                                                                                                                                | S2-010                                                                                                                                                                                                                                                                       |
| Explicar a diferença entre os funis                   | sem ajuda                                 | O diálogo "Novo funil" só mostra "Tipo: Vendas / Atendimento", sem dizer o efeito                                                                                                                                                                                                                                                                                        | S2-008 (frase de efeito dos modelos)                                                                                                                                                                                                                                         |
| Recolher/expandir o menu                              | 1 clique, persiste                        | **1 clique** (botão do rodapé/topo ou `[`); salva no servidor (debounce 400 ms) e em `localStorage`                                                                                                                                                                                                                                                                      | PRONTO (S2-019)                                                                                                                                                                                                                                                              |
| Chegar a qualquer seção                               | até 2 cliques                             | Seções do módulo sempre visíveis com o menu expandido: **1 clique**. Seções de Configurações do CRM (14): **2 cliques** (Configurações → seção). Menu recolhido: ícone leva à raiz do módulo: **2**                                                                                                                                                                      | S2-020 mexe nisso                                                                                                                                                                                                                                                            |

**Medida atual (S2-005/S2-006, fecha o M0):** a tabela antes × agora × meta de todas as jornadas está em [fluxo-crm-quadro.md](fluxo-crm-quadro.md); esta seção fica como o "antes".

**Medido no e2e depois da S2-014** (`e2e/ganhou-perdeu.spec.js`): ganhar no quadro = 1 gesto, 0 cliques; perder = 1 gesto + 2 cliques (motivo e Confirmar; antes, 1 gesto + 3). Pelo painel/ficha, `BotoesGanhouPerdeu`: Ganhou = 1 clique, Perdeu = 3 (Perdeu, motivo, Confirmar; antes, 7). O painel do S2-013 ainda precisa montar o componente (a S2-014 não edita `components/negocio/*`).

## 6. Onde o código contradiz ou dificulta o plano

1. **"Ganho e Perdido fixos no fim, nunca removidos".** O modelo é por **categoria** (`aberto`/`ganho`/
   `perdido`), não por nome. Hoje um funil pode ter **várias** etapas ganhas e perdidas (trocar de ganho para
   ganho é suportado e mantém a data do ganho; `garantirCategoriasObrigatorias` só exige **ao menos uma ativa**
   de cada). O modelo Pós-venda usa "Concluído/Cancelado" (categorias ganho/perdido). O editor deve fixar a
   **zona final** (etapas de categoria ganho/perdido), não o nome "Ganho". Funis existentes com 2+ finais
   precisam renderizar todos; a regra "nunca removidos" já é parcialmente verdadeira (excluir exige zero uso e
   manter uma ativa por categoria). Definir: o editor permite criar um segundo "ganho"?
2. **"Etapa em uso só desativa" já é verdade, mas "Mover negócios para…" não existe.** `excluirOpcao` responde
   409 com uso e `desativar` já funciona; a etapa desativada continua como coluna (marcada inativa) enquanto
   tiver card. A contagem `usos` (`contarUsos`) inclui oportunidades **arquivadas e na lixeira**, e essas **não
   aceitam edição** (`garantirAtiva`), então não dá para mover usando o service único. O botão precisa de
   endpoint novo (perfil Opus) que: respeite regras de obrigatoriedade do destino (motivo se for perdido), gere
   evento e histórico por card, e decida o que fazer com arquivadas (restaurar? mover sem evento? contar só as
   ativas e mostrar o resto?).
3. **Aba Cartão por funil não existe.** O layout do card é um único Layout do CRM por tenant
   (`layout.service.js`, sem `pipeline`); o doc do back lista "Campo por pipeline" em "Fica de fora". Sem mudança
   de back, a aba só pode **apontar** para Configurações → Layout do lead. Idem **duplicar funil**: o layout não
   é copiado porque não pertence ao funil.
4. **"Campos obrigatórios para entrar na etapa" é por chave e do tenant, não por funil.** `regras.service.js`
   (`normalizarRegra`) valida `condicao.status` contra as chaves da lista de status **do pipeline padrão**
   (`listas[TIPOS_LISTA.STATUS]`), e `regras-campos.service.js` compara por chave. Consequências: etapas de
   funis não padrão **não conseguem** ter regra própria por chave (só por categoria); e uma etapa nova cuja
   chave coincide com a de outro funil (clínica: `qualificado`, `novo`) **herda** a regra daquele. Atenção
   especial ao gerar chaves de modelos (S2-008). A aba Etapas só entrega "campos obrigatórios" de verdade com
   mudança de back (regra com `pipelineId`/id da etapa).
5. **Dias para esfriar:** o plano fala em "Configurações → Qualidade" e em probabilidade "em Configurações →
   Pipelines". O código tem três telas (alerta 4), e o payload das etapas não traz `staleDays`.
6. **Limite de funis é um número solto nos dois lados** (`LIMITE_POR_TENANT` no back, `LIMITE_PIPELINES` no
   front, mais texto "incluindo Vendas e Atendimento"). O front precisa ler o limite do back; o limite conta
   **todos** os pipelines, inclusive desativados (`count(*)` no insert), então "desativar" não libera vaga.
7. **Pós-venda na origem (S2-011):** o dado é 1 origem por destino e vários destinos por origem (alerta no
   S2-011). A tela "na origem" mascara isso.
8. **Mover para outro funil (S2-015) e meta de 3 cliques:** com `SelectSimples` são 2 cliques por seletor.
   Menu do card (1) + funil (2, 3) + etapa (4, 5) + confirmar (6) = **6**. Para chegar a 2 ou 3, usar submenu
   "Mover para outro funil ▸ <nome do funil>" que cai na primeira etapa aberta (ou na Entrada), com "Desfazer"
   por alguns segundos (princípio 11 da seção 9). Mover uma venda ganha para funil de Pós-venda muda o ciclo de
   vida da pessoa e a previsão.
9. **S2-013 "histórico e próxima tarefa" são por pessoa**, não por negócio (não há `deal_id` em
   `historico.service.js` nem em `atividades.service.js`). O painel mostrará dados da pessoa ou exigirá
   mudança de back.
10. **S2-016 "Descartar":** o plano não define se vira arquivada ou perdida; muda relatório e forecast.
11. **S2-012 "Lista":** é a primeira lista de oportunidades do produto (back novo), não só uma tela.
12. **Notificações antigas e recentes** apontam para `/kanban/pipeline` (seção 2). O redirecionamento é
    obrigatório, não opcional.
13. **Rótulo de tipo "Atendimento":** o `tipo` continua no banco; qualquer texto de tela que diga "funil de
    Atendimento" deve virar "Pós-venda" ou a frase de efeito do modelo.

## 7. Plano de implementação da Onda 3 (S2-009, S2-008, S2-020)

Convenções: B = back, F = front. Modelo sugerido segue o plano (`sprint-2-etapas.md`), ajustado onde o código
mostrou mais dificuldade. Ordem sugerida em negrito (T1, T2, …); itens com a mesma letra podem ir em paralelo.

### Fase 0 — limpar o terreno

- **T1 (F, Haiku) — sobras do S2-007.** Arquivos: `lib/tours.js` (262, 404), `config-listas/secao-listas.jsx:114`,
  `config-pipelines/detalhe-pipeline.jsx` (180, 210, aviso de exclusão), `secao-pipelines.jsx` (aviso de
  criação), `lib/tours.test.js` se citar. Testar: `grep -rniE "pipeline|novo status"` em strings visíveis;
  `pnpm test` do front. Pronto quando a busca do critério não acha nada visível.

### Fase 1 — S2-008 (modelos) e preparar o editor

- **T2 (B, Sonnet) — migration do nome "Pós-venda" + constante.** Arquivos: nova migration, `constants/pipelines.js`
  (`NOME_ATENDIMENTO`), testes e docs que citam o nome, `docs/produto/crm-oportunidades-e-pipelines.md`.
  Testar: teste de banco com tenant que tem "Atendimento", outro que o renomeou ("Suporte") e outro que já tem
  "Pós-venda"; rodar duas vezes (idempotência); reconcile em tenant novo cria "Pós-venda".
  Independente da A18, pode ir já. **Não rodar no Neon real.**
- **T3 (B, Sonnet) — gravar probabilidade e dias no insert por modelo; derivar chaves.** Arquivos:
  `crm-pipelines.repository.js` (`inserirPipelineDentroDoLimite` passa a gravar `default_probability`),
  `pipelines.service.js` (nova função que monta etapas de um modelo; slug + `chaveUnica`; garante ao menos 1
  aberta, 1 ganha, 1 perdida), testes de banco. Testar: cada modelo de fábrica cria etapas com os valores do
  modelo; ganho 100 e perdido 0; chaves únicas; limite respeitado em corrida (`travarPipelines`).
  Depende dos dados da A18 (`funis-modelos.js`) e do leitor `#core/configuracao-tenant`.
- **T4 (B, Sonnet) — API de modelos e criação por modelo.** Arquivos: `schemas/pipelines.schema.js`
  (aceitar `modeloId` e manter `tipo` por compatibilidade), `controllers/pipelines.controller.js`
  (`GET /crm/configuracoes/pipelines/modelos` → `{ limite, modelos:[{id, nome, efeito, tipo, etapas}] }`),
  `pipelines.service.js` (`criarPipeline`, mensagem de limite sem "Vendas e Atendimento" fixo). Esta rota
  também atende S2-017 (limite). Testar: rota antiga `{nome, tipo}` ainda cria; `modeloId` inválido dá 400;
  operador dá 403; limite lido da config muda sem deploy.
- **T5 (F, Sonnet) — diálogo "Novo funil" com modelos.** Arquivos: `config-pipelines/pipeline-dialog.jsx`
  (cartões de modelo com a frase de efeito, nome pré-preenchido, sem seletor de tipo), `api/pipelines.api.js`
  (`listarModelos`, `criarPipeline({nome, modeloId})`), `hooks/use-pipelines.js` (`useModelosDeFunil`),
  `secao-pipelines.jsx` (limite da API no lugar de `LIMITE_PIPELINES`, texto "Crie outro funil só se…"),
  `constants.js`, testes de `lib/pipelines.test.js`. Testar: unitário da escolha de modelo; e2e Playwright
  contando cliques (meta: 4 cliques e 1 min: abrir o diálogo, escolher o modelo, confirmar nome, criar).
  Depende de T4.

### Fase 2 — S2-009 (editor)

- **T6 (B, Haiku) — `staleDays` no payload das etapas.** Arquivos: `crm-options.repository.js`
  (`RETORNO_OPCAO_SQL`/`buscarStatusDoPipeline`), `pipelines.service.js` (`listarPipelines`), schema de resposta se
  houver; atualizar `crm-oportunidades-e-pipelines.md`. Testar: `GET /crm/configuracoes/pipelines` traz
  `staleDays` (inteiro ou `null`); campos antigos intactos. Habilita o editor sem 2ª consulta.
- **T7 (B, Opus) — "Mover negócios para…" em massa.** Arquivos: `pipelines.service.js` ou
  `oportunidades.service.js` (função nova que chama o service único por oportunidade ativa), controller e rota
  (`POST /crm/configuracoes/pipelines/:id/status/:opcaoId/mover-negocios`), schema, testes de banco. Testar:
  só move as ativas, respeita obrigatoriedade do destino (destino perdido exige motivo: rejeitar ou exigir
  `campos`), gera eventos e histórico, limita o lote (pedaços de 100, como a releitura do quadro), conflito
  de versão, arquivadas/lixeira (decisão da seção 6, item 2). **Recomendação:** se faltar tempo, cortar o botão e
  entregar a mensagem com a contagem e um link "ver negócios nesta etapa" (filtro do quadro), movendo o botão
  para a Onda 4.
- **T8 (F, Sonnet) — esqueleto do editor e pontos de abertura.** Arquivos: novo `components/funil-editor/
funil-editor.jsx` (Sheet largo ou diálogo grande com abas Etapas, Cartão, Automações, Acesso),
  `pages/quadro-page.jsx` (lápis ao lado do seletor, só gestão; abre por `?editar=funil`),
  `config-pipelines/detalhe-pipeline.jsx` e `secao-pipelines.jsx` (hospedam o mesmo componente; `?pipeline=`
  continua), `hooks/use-rascunho-config.js` (descarte de alterações). Testar: abrir e fechar mantém o quadro,
  a URL e o foco; só DONO/MASTER vê o lápis; OPERADOR vê leitura.
- **T9 (F, Sonnet) — aba Etapas: colunas, "+" entre elas, arrastar para reordenar, painel de edição.**
  Arquivos: `funil-editor/aba-etapas.jsx`, `funil-editor/etapa-painel.jsx` (nome, cor, probabilidade, dias),
  reutilizar `lib/listas.js`, `lib/inatividade.js`, `lib/probabilidade.js`, `useReordenarStatus` (envia **todos**
  os ids; ordem otimista com `comStatusReordenados`). Zona final fixa para ganho/perdido (item 1 da seção 6).
  "Campos obrigatórios para entrar": **não** entregar por funil (item 4); mostrar só leitura das regras por
  categoria com link para Regras de campo. Testar: unitários das regras puras (ordem, zona final, validações de
  dias 1 a 365 e probabilidade 0 a 100, ganho 100 e perdido 0 travados); e2e: adicionar e renomear etapa em até
  3 cliques sem trocar de tela (meta do item). Depende de T6; pode começar antes com mock.
- **T10 (F, Sonnet) — etapa em uso: desativar com mensagem e "Mover negócios para…".** Arquivos:
  `funil-editor/etapa-em-uso-dialog.jsx` (reaproveita o texto de `excluir-opcao-dialog.jsx`), `hooks/use-pipelines.js`.
  Depende de T7 (ou da versão cortada). Testar: mensagem mostra o número de `usos`; desativar não perde cards;
  etapa desativada continua como coluna inativa.
- **T11 (F, Haiku) — abas Acesso, Cartão e Automações.** Acesso: mover `VisibilidadeDoPipeline` para o editor.
  Cartão: texto + link para Configurações → Layout (não há layout por funil). Automações: resumo somente
  leitura (`resumoDaAutomacao`) com link para o destino, até a S2-011. Testar: render por papel; link correto.
- **T12 (F, Sonnet) — testes e2e e tutorial do editor.** `e2e/` (Playwright, com contagem de cliques das metas
  "adicionar etapa até 3" e "criar funil até 4"), `lib/tours.js` (tour do editor), `.agents/skills/crm-module/
references/pipelines-and-board.md`, `docs/produto` do back. Depende de T5 e T9.

### Fase 3 — S2-020 (já iniciado por outro agente)

- **T13 (F, Sonnet) — revisar e concluir o que está no working tree.** Não reescrever. Conferir contra o critério
  do item: grupo abre/fecha pela seta e lembra por usuário (`definirGruposAbertos`, limites 30/40 de
  `preferencias-menu.js`); seção atual destacada e grupo dela abre sozinho (`grupoAtivo`, `estaAberto`);
  menu recolhido mostra lista flutuante no hover; "Configurar <módulo>" no fim do grupo (campo `configuracao`);
  gaveta móvel; chaves de grupo estáveis (usar `entry.key`); teclado e `aria-expanded`. Testar: `grupos-menu.test.js`,
  `e2e/menu-grupos.spec.js`, `pnpm lint` e `pnpm test`; verificar que a rota `/kanban/pipeline` ainda acende o
  grupo certo até o redirecionamento (seção 2). Rodar a medida "qualquer seção em até 2 cliques".

### Ordem e paralelismo

```
T1 ──────────────────────────────────────────────┐
T2 (B) ─────────────────────────────────────────┐ │
A18 (outro agente) ─► T3 (B) ─► T4 (B) ─► T5 (F) │ ├─► T12
                     T6 (B) ─► T9 (F) ─► T10 (F) ─┤ │
                     T7 (B, Opus) ────────────────┘ │
T8 (F) ─► T9, T11 ──────────────────────────────────┘
T13 (F) em paralelo, independente
```

Primeiro: T1, T2, T6, T8, T13 (nenhum depende da A18). Depois T3 e T4 assim que a A18 estiver commitada;
T5 após T4; T9 e T10 após T6 e T7.

### Observações de teste que valem para todas

- Back: testes de banco ficam em `*.db.test.js` e usam banco de teste; **nenhum comando contra o `.env` real**.
- Front: lógica em `lib/*.js` com `*.test.js` (padrão do módulo); componentes só renderizam.
- Cada PR da jornada informa cliques **antes e depois** (seção 10 do plano, regra 1); os "antes" estão na seção 5.
- Convenção de modelo: Haiku para texto e movimentos mecânicos (T1, T6, T11), Sonnet para telas e services
  conhecidos (T2 a T5, T8 a T10, T12, T13), Opus só onde há regra de negócio nova e transação (T7; e S2-015 e
  S2-010 na Onda 4).

## 8. Perguntas em aberto para o dono

1. Renomear "Atendimento" também em quem o manteve de propósito é aceitável (seção 3)?
2. O editor permite mais de uma etapa ganha ou perdida por funil?
3. Arquivadas e na lixeira: o "Mover negócios para…" as ignora, restaura ou move sem evento?
4. "Campos obrigatórios para entrar na etapa" por funil entra agora (mudança de back nas regras) ou fica para a
   Onda 4 com leitura por categoria no meio-tempo?
5. Dev do Kanban: as 4 perguntas da seção 4 antes da Onda 5.
