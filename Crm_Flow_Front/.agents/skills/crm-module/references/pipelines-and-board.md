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
  `hooks/use-editor-de-funil.js`):** Sheet largo com as abas Etapas (editável, ver abaixo), Cartão (o layout é um só por empresa: link para Configurações → Layout do lead),
  Automações (resumo somente leitura via `resumoDaAutomacao`, com link para o funil de destino) e
  Acesso (`VisibilidadeDoPipeline`; operador lê, gestão altera). Abre por `?editar=funil`: no quadro
  pelo lápis ao lado do seletor (só `podeGerirFunil`: DONO/MASTER) e em Configurações → Funis pelo
  botão "Editar funil" (todos leem), preservando `?pipeline=`. Abrir empilha uma entrada no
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
  (meta 3), mover negócios, reabrir pelo lápis e OPERADOR só leitura.
- **Meta de cliques:** adicionar etapa = 2 cliques ("+" e "Adicionar etapa") + digitar o nome;
  renomear = 1 clique no nome + digitar + Enter. Sem sair do quadro.
- **Pipeline oculto (`visivelOperador`):** ocultar o pipeline padrão pede confirmação. Quando o lead
  chega com `status: null` (oportunidade principal em pipeline oculto), `marcarSemAcessoComercial`
  trava apenas o bloco comercial e mantém os dados de contato editáveis.

## Probabilidade padrão (FC1)

- Cada status de pipeline possui `probabilidadePadrao` (`0–100`; `ganho` = `100` e `perdido` = `0`,
  somente leitura via `probabilidadeFixa`). Edição na tabela de status salva no blur via
  `PUT …/status/:id`.
- A oportunidade exibe `probabilidadeEfetiva` com `(padrão do status)` quando a probabilidade própria
  é `null` (`textoDaProbabilidade`).
- Mudar de status zera a probabilidade própria; a resposta pode trazer `avisos`
  (`PROBABILIDADE_REDEFINIDA`), exibido via `avisoDeProbabilidade` (`lib/probabilidade.js`).
- Para manter/escolher uma probabilidade durante a mudança de status, envie **na mesma chamada**
  (`PATCH …/status` ou em `campos` do mover no quadro — **nunca** antes via `PUT /crm/oportunidades/:id`,
  pois a troca de status a apagaria).

## Quadro comercial (`pages/quadro-page.jsx`, `components/quadro/`, `lib/quadro.js`)

- **Flags no backend:** `crm.quadro_comercial` e `kanban_universal.quadros_entidade`. Rota montada
  sob `/kanban/pipeline/:quadroRef`; a galeria navega via `rotaDoQuadro` (`board-modo.js`) sem
  acoplar Kanban → CRM.
- **Ficha sobre o quadro:** `<Outlet context={{ baseDoLead: base }} />` devolve a navegação para o
  quadro e restaura o foco ao card (`state.focoAoFechar`, `state.aba`).
- **Movimentação e campos obrigatórios:**
  - Arraste otimista (`useMoverCard`) + alternativa por teclado/toque (“Mover para…”), respeitando
    `card.podeMover`. Botão “Adicionar” segue `podeMudarStatus`.
  - Erro `CAMPOS_OBRIGATORIOS` abre `CamposObrigatoriosDialog`: `separarObrigatorios` divide
    `error.fields` entre campos do `mover` (`motivoPerda`, `probabilidadeFechamento`), `PUT` da
    oportunidade e `PUT` do lead, gravando nessa ordem com o status por último.
  - `NovoCardDialog` permite vincular pessoa existente ou criar via `LeadForm` sem status
    (`camposDaPessoaNova`).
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
