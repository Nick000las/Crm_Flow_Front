# CRM — Pipelines, Oportunidades e Quadro Comercial

Referência dos contratos de oportunidades, probabilidades e quadro comercial (`/kanban/pipeline/:quadroRef`).

## Pipelines e oportunidades (sem feature flag)

- Uma pessoa pode ter N oportunidades (cada uma em um pipeline). Os campos comerciais exibidos em
  `/crm/leads` pertencem à oportunidade principal eleita pelo backend.
- `status` nunca é nulo (não ofereça “Nenhum”). `funil_estagio_id` e `estagio_nome` são id e nome do
  mesmo status — nunca exiba ambos juntos.
- `dataConversao` só aparece em status de categoria `ganho` (`camposDoStatus` em `lib/form-lead.js`
  remove do form e do payload; reabrir não reenvia).
- Limites de `valor` e probabilidade centralizados em `erroComercial`. Mesclar leads não escolhe
  dados comerciais (`CHAVES_SEM_ESCOLHA`).
- **Configurações › Pipelines (`components/config-pipelines/`):** abas por pipeline (`?pipeline=`),
  até o limite do plano (vem da API, não há constante no front). Status reutilizam tabela de Listas com `pipelineId` (troca rotas e
  invalida `invalidarStatus`). Automação existe só em `service`, com erros `automacao.*`.
- **Aba Oportunidades (`components/oportunidades/`, `lib/oportunidades.js`):** a key de status pode
  repetir entre pipelines — resolva o rótulo sempre por `statusDoPipeline(pipelines, pipelineId, key)`.
  Motivo de perda vem das opções do campo `motivoPerda`. Ganhar/perder/reabrir usam
  `MudarStatusDialog` (`PATCH`; `conflito: true` = gravou e exibe aviso). No `PUT`, `409` traz
  `details.atual`. Oportunidade arquivada ou lead anonimizado não exibem ações; “Ver a lixeira” só
  busca ao abrir.
- **Novo funil por modelo (S2-008/S2-017, `config-pipelines/novo-funil-dialog.jsx`,
  `lib/modelos-de-funil.js`):** `GET /crm/configuracoes/pipelines/modelos` →
  `{ limite, usados, modelos[] }` (`listarModelos`, `useModelosDeFunil`, chave `crmKeys.modelosDeFunil()`
  sob o prefixo de `pipelines`, então recarrega junto). Cartões `role="radio"` com nome, frase de
  efeito, etapas na ordem com cor e o tipo só como detalhe; sem seletor de tipo. Escolher o modelo
  preenche o nome (editável; nome digitado sobrevive à troca de modelo). `POST` manda só
  `{ nome, modeloId }` (com `tipo` junto dá 400). Ao criar, vai para `?pipeline=<id>&editar=funil`
  (`searchDoFunilCriado`). Limite: `estadoDoLimite` mostra "N de M funis" (`usados` conta os
  desativados) e desabilita o criar com motivo; sem dados não trava. Erros: `fields.modeloId` no
  cartão, `fields.pipeline` (mensagem pronta do back) no rodapé. Renomear continua em
  `pipeline-dialog.jsx`. Meta de cliques: 3 (abrir, modelo, criar) ou 4 com o nome editado; e2e
  `e2e/novo-funil.spec.js`.
- **Campo Valor:** campo do sistema em `/fields` (`monetario`). Sem acesso ao campo,
  `filtroComValor` remove `valorMin`/`valorMax` e oculta a faixa.
- **Editor de funil único (`components/funil-editor/`, `lib/funil-editor.js`,
  `hooks/use-editor-de-funil.js`):** Sheet largo com as abas Etapas (editável, ver abaixo; no pé, o link para o Layout do lead, que
  define os cartões de todos os funis),
  Automações (resumo somente leitura via `resumoDaAutomacao`, com link para o funil de destino) e
  Acesso (`VisibilidadeDoPipeline`; só gestão altera). Abre por `?editar=funil`: no quadro
  pelo lápis ao lado do seletor (só `podeGerirFunil`: DONO/MASTER) e em Configurações → Funis pelo
  botão "Editar funil" (a seção é só de gestão), preservando `?pipeline=`. Abrir empilha uma entrada no
  histórico (voltar fecha); foco volta ao botão (`focoAoFechar`). No quadro o editor roda dentro de
  um `RascunhoConfigProvider` próprio; fechar com rascunho pede descarte via `useRascunhoConfig`.
- **Aba Etapas editável (`funil-editor/aba-etapas.jsx`, `lib/etapas-funil.js`):** cartões lado a
  lado que quebram de linha (`ListaOrdenavel layout="grade"`), "+" antes e depois de cada etapa aberta
  (`useCriarEtapa`: `POST` e em seguida `PUT …/ordem`, pois o `POST` não escolhe a posição), renomear
  em linha (clique no nome, Enter salva, Esc cancela), painel de edição (`EtapaPainel`: nome, cor,
  probabilidade 0–100, dias 1–365 ou vazio; dias só com `crm.inatividade` e só em etapa aberta) e
  desativar/reativar. **Ganho e perdido são uma etapa de cada, na zona final fixa**: renomeiam, mas
  não arrastam, não desativam e têm 100%/0% travados. Reordenar envia **todos** os ids
  (`ordemAposMover`: zona móvel e depois a final; `useReordenarStatus` é otimista). **Salva a cada
  ação, sem rascunho** (o texto da aba avisa); por isso não usa `useRegistrarRascunhoConfig`. Campos
  obrigatórios por funil não existem: a aba só linka Regras de campo.
- **Etapa em uso (`etapa-em-uso-dialog.jsx`):** desativar com `usos > 0` abre o diálogo com o número
  de `usos` e, se `usosForaDoQuadro > 0`, o aviso de arquivados/lixeira (fora da contagem, não são
  movidos). "Mover negócios para…" escolhe etapa ativa do mesmo funil (destino perdido pede
  `motivoPerda`) e chama `POST …/status/:id/mover-negocios` (`moverNegocios`,
  `{ destinoOpcaoId, campos? }` → `{ movidos, ignorados, falhas[] }`); falha parcial é resposta 200,
  listada por negócio. "Desativar etapa" só aparece quando o funil recarregado traz `usos === 0`.
- **Tutorial do editor (`TOURS['funil-editor']` em `src/lib/tours.js`):** resolvido quando a URL tem
  `?editar=funil` (no quadro ou em Configurações → Funis); o botão "Ver tutorial do editor" dentro do
  painel o inicia (o `?` do shell fica atrás do Sheet). `data-tour`: `funil-editor-abas`, `-etapas`,
  `-inserir` (só gestão), `-finais`, `-aba-acesso` e `-ajuda`; os passos não dependem de dados. A aba
  Automações também linka o funil de origem. E2E ponta a ponta: `e2e/funil-fluxo-completo.spec.js`
  (fixtures em `e2e/helpers/funil.js`): criar por modelo em 3 cliques (meta 4), adicionar etapa em 2
  (meta 3), mover negócios, reabrir pelo lápis e OPERADOR sem edição.
- **Duplicar funil (S2-018, `funil-editor/botao-duplicar-funil.jsx`, `lib/duplicar-funil.js`):** botão
  "Duplicar funil" (só gestão, com `ConfirmationDialog` antes de criar) no cabeçalho do editor (prop `onDuplicado` do `FunilEditor`) e na lista
  de Configurações → Funis. `POST …/pipelines/:id/duplicar` (`duplicarPipeline`, `useDuplicarPipeline`)
  → `201` com o funil novo ("X (cópia)"); a tela abre a cópia no editor: em Configurações,
  `searchDaCopia` (`?pipeline=<id>&editar=funil`); no quadro, `rotaDaCopiaNoQuadro`. Usa o limite de
  `useModelosDeFunil` (`estadoDoLimite`): no limite o botão trava com o motivo; o 400 do back
  (`fields.pipeline`) aparece no `ApiErrorAlert`. A cópia leva etapas, visibilidade e Entrada; a
  automação de Pós-venda vem **desligada** (ligada nos dois criaria dois cards no ganho); regras de
  campo e layout do cartão não vão (são da empresa). E2E `e2e/duplicar-funil.spec.js`.
- **Etapa Entrada (S2-016, `funil-editor/entrada-do-funil.jsx`, `quadro/coluna-entrada.jsx`,
  `lib/entrada-do-quadro.js`, `hooks/use-entrada-do-quadro.js`):** o funil traz
  `entrada: { ativa, key }` (`key` fica gravada depois de desligar; código defensivo se o campo faltar).
  A aba Etapas mostra o toggle "Etapa Entrada" (`PUT` com `{ entradaAtiva }`, `useAtualizarPipeline`)
  e a Entrada **à parte, fixa no início**; as etapas comuns usam `funilSemEntrada(pipeline)`, então
  arrastar, inserir e reordenar nunca mexem nela (o back a mantém na frente). Desligar com negócios
  dentro pede confirmação (eles vão para a próxima etapa aberta); sem outra etapa aberta o back dá
  409 e a mensagem aparece. No quadro, `ehColunaDeEntrada(pipeline, coluna.ref)` troca `ColunaQuadro`
  por `ColunaEntrada` (sem arraste de entrada; cada card tem "Aceitar" = mover para
  `colunaDeAceite`, pelo `moverCard` da página, e "Descartar" = arquivar com confirmação,
  `POST /crm/oportunidades/:id/arquivar`, **não** marca perdido: decisão em aberto para o dono).
  `ColunaEntrada` não toca `card-quadro.jsx`, `use-quadro.js` nem `lib/quadro.js`. E2E
  `e2e/funil-entrada.spec.js`.
- **Pós-venda na origem (S2-011, `funil-editor/automacao-na-origem.jsx`, `lib/automacao-na-origem.js`):**
  na aba Automações de um funil de **Vendas**, a gestão vê primeiro a chave; ligada, aparecem Funil
  de pós-venda, Etapa inicial e Responsável, sem resumo repetido. O `AutomacaoForm` (com
  `origemFixa`, `seletorDoDestino`, `desligadaNaoMuda`, `substitui` e `bloqueio`) grava no
  **destino** (`PUT …/pipelines/:destinoId`, `automacao.origemId` = o funil de Vendas); o dado
  continua sendo 1 origem por destino. `avisosDaOrigem`: `substitui` quando o destino hoje recebe de
  outra origem; `bloqueio` (e Salvar desabilitado) quando outro Pós-venda ativo já cria card para a
  mesma origem, porque cada venda ganha criaria dois cards (o back também recusa, 400 em
  `automacao.origemId`). Pós-venda continua configurável em Configurações → Funis. E2E
  `e2e/automacao-origem.spec.js`.
- **Painel do negócio (S2-013, `components/negocio/painel-negocio.jsx`, `lib/painel-negocio.js`,
  `hooks/use-painel-do-negocio.js`):** clicar no card do quadro ou na linha/link da lista de Negócios
  abre um Sheet em rota filha, `/crm/negocios/oportunidades/:id` (`caminhoDoPainel`; o `?pipeline=` e a
  visão ficam na URL; `/crm/oportunidades/:id`, a `rotaFicha` do back, redireciona para cá). Lê
  `GET /crm/oportunidades/:id` (`crmKeys.painelDoNegocio`, no prefixo `leads()`, então mudar a
  oportunidade o recarrega): `{ oportunidade, pessoa, proximaTarefa, historico: { vinculado, itens } }`.
  `proximaTarefa` é da **pessoa** (atividade não liga a negócio); `historico.vinculado: false` = caiu
  para o da pessoa (a legenda diz "Da pessoa"). Valor, Probabilidade e Etapa só aparecem se vierem no
  payload (o papel que não os vê não tem a linha nem "Mover para…"). No topo, "Editar negócio" (ou
  "Preencher negócio") abre o `OportunidadeDialog`; "Novo negócio" fica no "⋯"; "Mover para…" não
  lista Ganho e Perdido (há botões). Reaproveita `MudarStatusDialog`
  (prop `statusInicial` do "Mover para…"), `MoverFunilDialog` (prop `aoMover` recarrega o painel) e,
  na edição rápida, o `LeadForm` + `useContextoDoForm` + `useAtualizarLead` da ficha com só nome,
  telefone e e-mail (`camposDaEdicaoRapida`). "Abrir ficha completa" vai para
  `/crm/negocios/leads/:leadId` (`destinoDaFichaCompleta`). Fechar: se abriu por dentro
  (`state.focoAoFechar`) volta uma entrada (o voltar do navegador faz o mesmo), senão vai para
  Negócios; o foco volta ao card/linha. Meta de cliques: ver o resumo = 1 (o card); editar a pessoa e
  fechar = 4 (card, Editar pessoa, Salvar, Fechar). E2E `e2e/painel-negocio.spec.js`.
- **Ficha ↔ quadro e segunda venda (S2-006, `lib/card-no-quadro.js`):** cada negócio da aba
  Oportunidades tem "Ver no quadro" (`ItemOportunidade` prop `destinoNoQuadro`, só se
  `temCardNoQuadro`: não arquivado/na lixeira, funil ativo e visível) que leva a
  `/crm/negocios?pipeline=<id>` (ganho/perdido com `&fechados=1`, `destinoDoCardNoQuadro`) com
  `state.cardEmDestaque = <id>`; o `CardQuadro` lê `cardEmDestaque(state)`, marca o `li` com
  `aria-current` + anel, centraliza e foca o título. Card além dos 50 carregados não é achado
  (pendência P8). O painel mostra "Ver no quadro" só quando `quadroMostraOCard` é falso (Lista,
  outro funil, fechado fora da visão) e navega com `replace`; por link direto, fechar o painel foca
  `idCardDoQuadro(id)` se existir. "Nova oportunidade" no painel (some com pessoa anonimizada) abre o
  `OportunidadeDialog` com `pipelineInicial` = funil do negócio (`funilDaNovaOportunidade`): segunda
  venda em 4 cliques (o "Novo negócio" do painel fica no "⋯"), sem criar pessoa. Medidas antes × agora × meta em
  `docs/ux/fluxo-crm-quadro.md`; e2e `e2e/fluxo-crm-quadro.spec.js` (inclui celular 390 px).
- **Meta de cliques:** adicionar etapa = 2 cliques ("+" e "Adicionar etapa") + digitar o nome;
  renomear = 1 clique no nome + digitar + Enter. Sem sair do quadro.
- **Pipeline oculto (`visivelOperador`):** ocultar o pipeline padrão pede confirmação. Quando o lead
  chega com `status: null` (oportunidade principal em pipeline oculto), `marcarSemAcessoComercial`
  trava apenas o bloco comercial e mantém os dados de contato editáveis.

## Probabilidade padrão (FC1)

- Cada status de pipeline possui `probabilidadePadrao` (`0–100`; `ganho` = `100` e `perdido` = `0`,
  somente leitura via `probabilidadeFixa`). Desde a S2-010 só o painel da etapa do editor de funil a
  edita (ver abaixo).
- **Dias e probabilidade num lugar só (S2-010):** `EtapaPainel` (`funil-editor/etapa-painel.jsx`) é
  o único lugar que grava `probabilidadePadrao` e `staleDays`, por `PUT …/pipelines/:id/status/:id`
  (`useAtualizarOpcao(pipelineId)`, que relê funis, listas e a resposta não traz
  `staleDays`). `corpoDaEdicao` manda só o que mudou: **nunca** `staleDays` (nem `null`) de
  etapa cujos dias não foram alterados; vazio só desliga quando antes havia dias. No back, as duas
  rotas antigas caem no mesmo service (`etapa-parametros.service.js`), e etapa que vira ganho/perdido
  perde os dias lá mesmo (o front não manda `staleDays: null` junto).
  Listas e Funis não têm campo de dias nem de probabilidade; `/crm/configuracoes/inatividade`
  redireciona para Funis. E2E: `e2e/dias-e-probabilidade.spec.js`.
- A oportunidade exibe `probabilidadeEfetiva` com `(padrão do status)` quando a probabilidade própria
  é `null` (`textoDaProbabilidade`).
- Mudar de status zera a probabilidade própria; a resposta pode trazer `avisos`
  (`PROBABILIDADE_REDEFINIDA`), exibido via `avisoDeProbabilidade` (`lib/probabilidade.js`).
- Para manter/escolher uma probabilidade durante a mudança de status, envie **na mesma chamada**
  (`PATCH …/status` ou em `campos` do mover no quadro — **nunca** antes via `PUT /crm/oportunidades/:id`,
  pois a troca de status a apagaria).

## Negócios: Quadro | Lista (S2-012, `pages/negocios-page.jsx`, `components/negocios/`)

- **Rota e estado na URL:** `/crm/negocios` (`ROTAS_CRM.NEGOCIOS`; item "Negócios" do grupo CRM no
  registry, 1 clique do menu até o quadro do funil principal). `?visao=quadro|lista` (quadro omitido),
  `?pipeline=<id>` (sem ele, o funil principal), mais `q`, `f`, `pagina`, `tamanho` da lista de
  pessoas e, na lista, `etapa`, `status` (aberto/ganho/perdido), `responsavel`, `ordem`, `direcao`.
  Regras puras em `lib/negocios-url.js` (`escreverNegocios`, `searchDaVisao`, `paramsAoTrocarDeFunil`,
  `destinoDaRotaAntiga`). `ROTAS_CRM.quadro(id)` = `/crm/negocios?pipeline=<id>`; `leadNoQuadro` abre a
  ficha por cima (`/crm/negocios/leads/:leadId?pipeline=`). Nunca concatene `/leads/...` em `quadro()`.
- **Estrutura:** `NegociosPage` (rota filha do `KanbanLayout`, só reaproveitado como pai: socket pelo
  `Outlet`) renderiza `CabecalhoNegocios` (seletor de funil, lápis + `FunilEditor`, `AlternanciaVisao`,
  Atualizar), depois `QuadroPage quadroRef` (visão Quadro, sem cabeçalho próprio) ou `ListaNegocios`,
  e o `<Outlet context={{ baseDoLead: ROTAS_CRM.NEGOCIOS }} />` da ficha, igual nas duas visões.
- **Lista:** `GET /crm/oportunidades` (`api/negocios.api.js`, `use-negocios.js`, chave
  `crmKeys.negocios`, dentro do prefixo `leads()`). Servidor filtra, ordena e pagina (máx. 100 por
  página). Colunas em `lib/negocios-lista.js` (`colunasDaLista`: valor e probabilidade somem sem o
  campo em `/fields`, como a ordem). `aberto` aparece como "Ativo". Estados: skeleton, vazio do funil,
  vazio com filtro (limpar), página além da última, erro/403. Linha e link do título abrem a ficha
  (`state.focoAoFechar = idNegocioDaLista(id)`).
- **Rotas antigas:** `/kanban/pipeline[/:quadroRef[/leads/:leadId]]` e `/crm/funil` renderizam
  `RedirecionarParaNegocios` (`<Navigate replace>` com `search` e `state` preservados). As
  notificações guardam `rota: '/kanban/pipeline'`; `destinoCrm` traduz.
- **Kanban:** nada em `src/modules/kanban` muda (D-S2-8). A galeria `/kanban` ainda lista os quadros
  de funil (via `board-modo.js`, que aponta ao caminho antigo e cai no redirecionamento); pendências em
  `docs/ux/funis-e-navegacao.md` (seção 4). E2E: `e2e/negocios.spec.js`.

## Quadro comercial (`pages/quadro-page.jsx`, `components/quadro/`, `lib/quadro.js`)

- **Flags no backend:** `crm.quadro_comercial` e `kanban_universal.quadros_entidade`. A visão Quadro
  de Negócios é o `QuadroPage`; a galeria navega via `rotaDoQuadro` (`board-modo.js`) sem acoplar
  Kanban → CRM (o caminho antigo redireciona).
- **"Novo negócio" no cabeçalho:** salva por `/kanban/quadros`, então só aparece com
  `temQuadroComercial(user)` (`lib/quadro.js`: módulo Kanban e as duas flags), nas duas visões.
- **Ficha sobre o quadro:** o `Outlet` com `baseDoLead` mora em `NegociosPage`; devolve a navegação
  para Negócios e restaura o foco ao card (`state.focoAoFechar`, `state.aba`).
- **Movimentação e campos obrigatórios:**
  - Arraste otimista (`useMoverCard`) + alternativa por teclado/toque (“Mover para…”), respeitando
    `card.podeMover`. Botão “Adicionar” segue `podeMudarStatus`.
  - Erro `CAMPOS_OBRIGATORIOS` abre `CamposObrigatoriosDialog`: `separarObrigatorios` divide
    `error.fields` entre campos do `mover` (`motivoPerda`, `probabilidadeFechamento`), `PUT` da
    oportunidade e `PUT` do lead, gravando nessa ordem com o status por último.
  - `NovoCardDialog` permite vincular pessoa existente ou criar via `LeadForm` sem status
    (`camposDaPessoaNova`).
- **Mover para outro funil (S2-015, `quadro/mover-funil-dialog.jsx`):** item "Mover para outro
  funil…" no menu do card (só com `podeMover` e outro funil ativo visível: a listagem já tira os
  ocultos do OPERADOR). Diálogo curto: funil e etapa em botões `role="radio"`, motivo só se a etapa
  for perdida. Abre com `destinoSugerido` marcado (de Vendas, o Pós-venda; de outro, o padrão; na
  1ª etapa aberta), então o caminho comum é **3 cliques** (menu, item, "Mover"); outro funil = +1.
  `POST /crm/oportunidades/:id/mover-funil` (`moverParaOutroFunil`, corpo `corpoDoMoverFunil`:
  `{ pipelineId, status, motivoPerda?, expectedUpdatedAt }`). Versão antiga é **409** (não grava),
  funil oculto 403, desativado/igual 400. `useMoverParaOutroFunil` não é otimista (o diálogo vive no
  card): no sucesso tira o card da coluna em toda consulta e invalida `chavesAposMoverDeFunil` (os
  dois quadros e a ficha: lead, oportunidades, histórico). O aviso vai pelo `state.aviso` da rota,
  porque o card (e o diálogo) desmontam. O diálogo fica fora do `li` do card, para clique e ponteiro
  não abrirem a ficha nem arrastarem. Histórico `oportunidade_movida_de_funil` mostra
  `detalhes.resumo`. E2E: `e2e/mover-funil.spec.js`.
- **Ganhou e Perdeu em um gesto (S2-014, `lib/ganhou-perdeu.js`):** ganho e perdido não são colunas
  do quadro: `colunasDaVisao` deixa só as etapas abertas, e ao arrastar um card aparecem no rodapé as
  faixas "Ganhou" e "Perdeu" (`quadro/faixas-ganhou-perdeu.jsx`, destinos do dnd-kit dentro da área
  do arraste `data-drag-boundary`: fora dela o modifier de limites barraria o card). A faixa usa a
  **primeira etapa ativa** da categoria (`etapasFinais`); funil antigo com várias segue com todas no
  menu "Mover para…" (que continua sendo a alternativa). Ganhou = o mover de sempre, sem clique.
  Perdeu abre `quadro/perdeu-dialog.jsx` (lista de motivos em `Radio`, foco no primeiro, motivo +
  Confirmar = **2 cliques**) quando o papel edita o campo Motivo e ele tem opções
  (`pedeListaDeMotivos`); senão move direto e `CAMPOS_OBRIGATORIOS` cai no
  `CamposObrigatoriosDialog`. O menu "Mover para…" até "Perdido" usa o mesmo diálogo
  (`pedirMover`). Teclado: alça "Arrastar <card>" (`AlcaDoCard`, também a do toque, `touch-none`) +
  `KeyboardSensor`; `teclado-do-quadro.js` faz as setas saltarem de destino em destino
  (`alvoNaDirecao`) e a colisão do teclado é o destino escolhido; avisos de leitor de tela em
  português. Faixas respeitam `prefers-reduced-motion` (`motion-reduce:transition-none`).
  `quadro/botoes-ganhou-perdeu.jsx` traz os mesmos dois botões para o painel do negócio (autônomo:
  colunas, campos, mover e diálogos próprios; Ganhou = 1 clique, Perdeu = 3).
  **Filtro "Ganhos / Perdidos"** (`?fechados=1`, `lerFechados`): mostra só as colunas finais; a
  consulta ganha `filtros.categoriaDaEtapa: ['ganho','perdido']` (`consultaDaVisao`, chave do CRM no
  back, `crm-quadro-comercial.md`); sem a visão a chave não é enviada. Arquivados e lixeira ficam
  fora. E2E: `e2e/ganhou-perdeu.spec.js`.
- **Busca, filtros e ordenação no servidor (`lib/quadro-consulta.js`):** busca e filtro vivem na
  URL (`useEstadoLista`); ordenação vive no `localStorage` por tenant/quadro (`useOrdemDoQuadro`).
  Colunas esperam `/fields` e carregam sob visibilidade (`useVisivelUmaVez`). Ao mover, envie o
  filtro ativo (`saiuDoFiltro` remove o card e informa o usuário) e recarregue apenas as colunas
  tocadas (`recarregarColunas`).
- **Tempo real (`useTempoRealDoQuadro`, `lib/quadro-tempo-real.js`):** socket vem do `KanbanLayout`
  pelo `Outlet`. Emite `quadro:watch` ao abrir e reconectar; `quadro:changed` agrupa IDs por `400 ms`
  e relê em lotes de 100 via `/cards/por-ids` com os `filtros` ativos (sem `ordem`). A releitura
  aguarda arraste/mover em andamento e descarta respostas se a consulta mudou. `404` encerra a sala e
  exibe “Quadro indisponível”.

## Orçamentos do negócio (S2-D02)

- **Flag `crm.orcamentos`** (`CRM_FEATURES.ORCAMENTOS`): sem ela a seção "Orçamentos" some do painel
  do negócio (`components/negocio/orcamentos-secao.jsx`, montada em `painel-negocio.jsx`; negócio
  arquivado = só leitura). Itens do catálogo só com `crm.catalogo`; sem ela, só item avulso.
- **Camadas:** `api/orcamentos.api.js` (listar, obter, criar, editar com `versao`, situação, nova
  versão, excluir, histórico), `hooks/use-orcamentos.js` (relê a lista após cada mutação, inclusive
  em 409), `lib/orcamento.js` (puro, com `orcamento.test.js`), editor em `orcamento-editor.jsx` +
  `orcamento-itens.jsx` (Dialog, itens empilham no celular) e `orcamento-cartao.jsx` (linha da lista
  com ações por situação). E2E: `e2e/orcamentos.spec.js`.
- **Dinheiro e prévia:** centavos inteiros e percentual em número (2 casas, `percentualDeTexto`
  aceita "10,5"). `calcularPrevia` replica a regra do back (desconto sempre para baixo, geral sobre a
  soma já com os descontos dos itens, BigInt nos produtos) **só para exibir enquanto edita**: o valor
  salvo/exibido depois vem sempre da resposta do back.
- **Teto de desconto:** `itensAcimaDoTeto` avisa na prévia (`role="status"`, mostra o teto; sem teto,
  qualquer desconto > 0 passa e o texto manda o dono definir em Atendimento → Configurações →
  Autonomia). A recusa `desconto_acima_do_teto` (400) mostra a mensagem do back; só se
  `podeExcederTeto` (DONO) oferece "Salvar mesmo assim (exceção do dono)" com `ConfirmationDialog`,
  reenviando `excederTeto: true`. OPERADOR nunca vê o botão (o back também recusa com 403).
- **Situações:** rascunho (editar, enviar, excluir) → enviado (aceitar, recusar) → aceito/recusado;
  "expirado" é calculado pelo back (`situacao`), a ação vem de `situacaoGravada` (`acoesDoOrcamento`):
  rascunho expirado edita mas não envia; enviado expirado não aceita. Nova versão em qualquer uma.
- **Erros:** `interpretarErro` mapeia `fields` `itens.N.campo` para mensagens por linha e usa
  `details.motivo`; `versao_desatualizada` (409) = "Este orçamento foi alterado por outra pessoa" e
  recarrega.
- **PDF do orçamento (S2-D03):** botão "Baixar PDF" no `orcamento-cartao.jsx` (qualquer papel, em
  qualquer situação, inclusive negócio arquivado). `api/orcamentos.api.js#baixarPdfDoOrcamento` faz
  `authApi.get('.../orcamentos/:id/pdf', { responseType: 'blob' })`: o token vai no cabeçalho
  `Authorization`, nunca na URL; `hooks/use-pdf-do-orcamento.js` salva com `salvarBlob`
  (`lib/download.js`), com o nome do `Content-Disposition` só se seguro (`nomeDoArquivoDoPdf`, senão
  `orcamento-<n>.pdf`). Estado por cartão: carregando (`aria-busy`, botão desativado, "Gerando
  PDF…"), pronto (`aria-live` discreto) e erro (`role="alert"` com `mensagemDoErroDoPdf`: 404, 403,
  503/429 fila cheia com "Tentar de novo", 409 valores que não conferem ou PDF grande, rede). Texto
  em `lib/orcamento-pdf.js` (com `orcamento-pdf.test.js`). O PDF (marca do tenant, valores salvos)
  é do back; o front não monta nem recalcula nada. E2E: `e2e/orcamentos.spec.js` (3 testes `Baixar PDF`).

## Negócios: Quadro e Lista com a mesma barra

- `components/quadro/filtros-do-quadro.jsx` serve às duas visões: busca, "Filtrar negócios",
  Visões e "Ganhos / Perdidos" (`?fechados=1`), com o mesmo estado na URL. A Lista não mostra a
  ordem (ordena pelo título da coluna), põe a faixa de pontuação da conversa em `children`, manda o
  filtro em `filtros` (JSON, com `categoriaDaEtapa`) e só tem a coluna Status nos fechados.
- "Novo negócio" no topo (`cabecalho-negocios.jsx`) abre o `NovoCardDialog` na primeira etapa
  aberta que não é a Entrada. Lead com negócio sem dados no funil não ganha um segundo: o botão vira
  "Preencher negócio" (`usePreencherNegocio`). Se a gravação falhar no meio, tentar de novo continua
  no mesmo negócio (`negocioParaPreencher`), até trocar de lead ou fechar.
