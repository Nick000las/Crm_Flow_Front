# Índice do Projeto — Módulo Kanban Nativo

> Gerado automaticamente por `pnpm index:update` (39 arquivos).
> Galeria, quadro nativo, gestão de quadros/equipe, editor de cards, ações em lote, relatório e tempo real em `src/modules/kanban/`.

## Componentes (`components/`)

- `src/modules/kanban/components/available-board-card.jsx` — `AvailableBoardCard` · Cartão de um quadro. O cartão inteiro abre o quadro; para a gestão, o menu "⋯" configura e exclui (só qu…
- `src/modules/kanban/components/board-archives.jsx` — `BoardArchives`
- `src/modules/kanban/components/board-filters.jsx` — `BoardFilters`
- `src/modules/kanban/components/board-report.jsx` — `BoardReport`
- `src/modules/kanban/components/board-settings-form.jsx` — `BoardSettingsForm` · Edita os dados e a equipe do quadro, incluindo o usuário atual como editor sem seleção manual.
- `src/modules/kanban/components/bulk-card-actions.jsx` — `BulkCardActions` · Orienta a seleção de cards e explica o efeito das ações em lote antes de aplicá-las.
- `src/modules/kanban/components/card-activity.jsx` — `CardActivity` · Histórico do card: quem fez o quê e quando, com a etapa de destino nas movimentações.
- `src/modules/kanban/components/card-comments.jsx` — `CardComments`
- `src/modules/kanban/components/card-editor.jsx` — `CardEditor` · Renderiza o editor de cards, preserva rascunhos e valida dados antes do envio.
- `src/modules/kanban/components/card-extensions.jsx` — `CardExtensions`
- `src/modules/kanban/components/card-flow-fields.jsx` — `CardFlowFields` · Edita próxima ação, motivo do bloqueio e dependências do card dentro do formulário compartilhado.
- `src/modules/kanban/components/card-vinculo.jsx` — `CardVinculo` · Pessoa do CRM ligada ao card. Fica fora do form do card e vale na hora, sem "Salvar": o vínculo não entr…
- `src/modules/kanban/components/column-flow-fields.jsx` — `ColumnFlowFields` · Campos nativos nomeados: o formulário mantém uma única fonte de envio.
- `src/modules/kanban/components/editor-dialog.jsx` — `EditorDialog`
- `src/modules/kanban/components/email-preferences.jsx` — `EmailPreferences`
- `src/modules/kanban/components/kanban-card.jsx` — `CardsDoQuadro, LugarDoCard, KanbanCard`
- `src/modules/kanban/components/kanban-connection-status.jsx` — `KanbanConnectionStatus` · Renderiza o aviso discreto de indisponibilidade do tempo real no Kanban. Estados transitórios ('connecti…
- `src/modules/kanban/components/kanban-realtime-provider.jsx` — `KanbanRealtimeProvider`
- `src/modules/kanban/components/member-avatar.jsx` — `MemberAvatar`
- `src/modules/kanban/components/team-member-picker.jsx` — `TeamMemberPicker`

## Hooks (`hooks/`)

- `src/modules/kanban/hooks/use-available-boards.js` — `useAvailableBoards`
- `src/modules/kanban/hooks/use-busca-pessoas.js` — `useBuscaPessoas` · Busca de pessoas para vincular ao card, nas rotas do CRM.
- `src/modules/kanban/hooks/use-kanban-events.js` — `useKanbanConnection, useKanbanEvents` · Os callbacks recebem o estado mais recente sem reconectar a cada renderização.

## Regras puras (`lib/`)

- `src/modules/kanban/lib/board-layouts.js` — `BOARD_LAYOUTS`
- `src/modules/kanban/lib/board-modo.js` — `modoDoQuadro, quadrosNativos, ehQuadroDeEntidade, rotaDoQuadro, quadrosDaGaleria` · Os quadros que a galeria sabe abrir.
- `src/modules/kanban/lib/board-types.js` — `getBoardTypeLabel`
- `src/modules/kanban/lib/card-activity.js` — `reordenou, agruparAtividades` · Regras do histórico do card: o que é reordenação e como agrupar eventos repetidos.
- `src/modules/kanban/lib/card-details.js` — `PRIORITIES, LABEL_COLORS, getCardDetails, getDueState, formatDueDate, hasNewerCardVersion` · Respostas paralelas podem chegar fora de ordem; só uma versão mais nova é conflito.
- `src/modules/kanban/lib/flow.js` — `getStageAge, columnRulesFromForm`
- `src/modules/kanban/lib/kanban-realtime-context.js` — `KanbanRealtimeContext`
- `src/modules/kanban/lib/notificacoes.js` — `TIPO_KANBAN_CARD_ATRIBUIDO, TIPO_KANBAN_CARD_MOVIDO, TIPO_KANBAN_CARD_BLOQUEADO, TIPO_KANBAN_COMENTARIO, TIPO_KANBAN_MENCAO, TIPO_KANBAN_PRAZO_HOJE +2` · Regras puras das notificações in-app emitidas pelo módulo Kanban: tipos conhecidos e resolução do destin…
- `src/modules/kanban/lib/team-selection.js` — `TEAM_PAGE_SIZE, filterTeamMembers, updateTeamSelection`
- `src/modules/kanban/lib/vinculo.js` — `FLAG_VINCULO, TIPO_PESSOA, podeVincular, contatoDaPessoa` · Segunda linha de um resultado da busca.

## Páginas e CSS (`pages/`)

- `src/modules/kanban/pages/boards-gallery-page.jsx` — `BoardsGalleryPage` · Quadros: a única tela de quadros. Todos abrem os seus; a gestão também cria, configura e exclui (menu "⋯…
- `src/modules/kanban/pages/boards-management-route.jsx` — `BoardsManagementRoute` · Rota antiga de "Gerenciar quadros": a gestão ficou na própria tela de Quadros, no menu de cada cartão. L…
- `src/modules/kanban/pages/kanban-entry-page.jsx` — `KanbanEntryPage` · Entrada de '/kanban': a galeria ou, com '?quadro=' na URL, o quadro. As duas carregam sob demanda; abrir…
- `src/modules/kanban/pages/kanban-layout.jsx` — `KanbanLayout` · O socket vai pelo 'Outlet': o quadro comercial é do CRM, que não importa o Kanban.
- `src/modules/kanban/pages/kanban-page.jsx` — `KanbanPage` · Coordena a interação com um quadro nativo: consultas, editor, filtros, movimentação e ações em lote.
- `src/modules/kanban/pages/kanban.css` — Resumo do card no quadro

Voltar ao [Índice de Arquivos](INDEX.md) ou ao [Índice Geral](../../INDEX.md).
