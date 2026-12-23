---
name: kanban-module
description: Implementar e revisar o módulo Kanban nativo no frontend Flow CRM: galeria de quadros (/kanban), quadro nativo (?quadro=:id), criação e configuração de quadros e equipe (na própria /kanban), colunas, cards avançados, extensões, automações de fluxo, ações em lote, relatórios e tempo real via Socket.IO. Para o quadro comercial de pipelines (/crm/negocios), use crm-module.
---

# Módulo Kanban Nativo — Frontend Flow CRM

Use esta skill ao trabalhar em `src/modules/kanban/`. Combine com
[motion-and-drag.md](../../patterns/motion-and-drag.md),
[dialogs-and-confirmations.md](../../patterns/dialogs-and-confirmations.md) e
[state-api-and-realtime.md](../../patterns/state-api-and-realtime.md).

## Mapa de arquivos (`project-index`)

- **Todos os arquivos do Kanban nativo:** [kanban.md](../../references/project-index/kanban.md)

## Estrutura e separação de responsabilidades

- **Galeria (`/kanban`):** lista quadros nativos e pipelines comerciais disponíveis; abre nativos
  via `?quadro=<id>` e pipelines via `/kanban/pipeline/:quadroRef` (`board-modo.js`, sem importar o
  CRM).
- **Gestão na própria galeria (`/kanban`, `DONO`/`MASTER`):** criar, configurar e excluir pelo
  menu "⋯" de cada quadro; `/kanban/quadros` só redireciona. **Não exiba** lista/avatares de equipe
  na tela operacional do quadro (só seletores de responsável em cards e filtros).
- **Criação com modelos (`board-layouts.js`):** exibe as etapas antes de salvar e envia
  `colunasIniciais` na mesma requisição de criação. Não aplique modelo em edição.
- **Acesso automático do autor:** `BoardSettingsForm` recebe `currentUser` e inclui o autor uma
  única vez como `editor` no payload (mesmo fora da lista selecionável), informando isso na UI.
- **Seleção de equipe (`TeamMemberPicker`):** busca sem acentos, filtros, páginas de 20 e ações em
  lote sobre os resultados filtrados. Mantenha os IDs selecionados em estado do formulário (nunca
  derive só dos checkboxes visíveis); filtrar/paginar não descarta escolhas; loading/erro bloqueia
  salvar preservando rascunho.

## Operação do quadro e ferramentas

- **Permissões de leitura/escrita:** participantes são `editor` ou `leitor`. Use `board.canEdit`
  para modo somente leitura mantendo o editor consultável; leitores não recebem controles de escrita
  nem lote.
- **Filtros (`BoardFilters`):** barra de uma linha com busca, atalhos em chips (`aria-pressed`) e
  "Mais filtros" (selects de prioridade/responsável/prazo, recolhidos; abrem sozinhos quando há um
  filtro que os atalhos não mostram). Até 10 filtros salvos por usuário/quadro no navegador (sem
  tokens). Trocar filtros não remonta o editor.
- **Card (`KanbanCard`):** clicar em qualquer ponto abre o editor; o rodapé mostra prazo, checklist,
  comentários (só quando há) e o avatar do responsável. Mover, atribuir, priorizar, reordenar,
  concluir prazo e arquivar ficam no menu "⋯" do card.
- **Limite WIP:** exibe contagem e aviso visual, sem bloquear movimentação de cards.
- **Arraste nativo limitado:** usa `useBoundedNativeDrag`, indicador antes/depois do card ou fim da
  coluna, restauração otimista em erro e controles de movimento por teclado.
- **Arquivamento reversível (`BoardArchives`):** restaura no fim da coluna original. Nunca confunda
  arquivar com excluir; avise antes de descartar rascunhos.
- **Ações em lote (`BulkCardActions`):** até 100 cards via `POST /kanban/boards/:id/cards/lote`
  (mover, atribuir, etiquetar, arquivar) enviando `expectedUpdatedAt` por card. “Selecionar
  resultados” respeita os filtros atuais.

## Cards avançados, fluxo e vínculo

- **`CardEditor`:** abas acessíveis (Detalhes, Comentários, Histórico). Preserve rascunhos ao trocar
  de aba e confirme descarte antes de fechar. Use `ConfirmationDialog` (top layer) para exclusões
  aninhadas.
- **`CardFlowFields` e `ColumnFlowFields`:** próxima ação (título/data/conclusão/lembrete), bloqueio
  com responsável, dependências entre cards do mesmo quadro (`dependenciasResolvidas` para
  arquivados) e regras de entrada/automação por coluna (`columnRulesFromForm`, prazo `0` = hoje no
  fuso da empresa). Preserve `dadosExtras` completos para compatibilidade com cards antigos.
- **Idade na etapa (`etapaDesde`):** vem do servidor (muda só ao trocar de coluna/restaurar; relógio
  atualiza a cada minuto; destaque padrão após 7 dias, nulo desativa).
- **`CardExtensions`:** bloqueio, links, anexos (downloads binários, até 3 arquivos de 200 KB;
  maiores usam link HTTP/HTTPS; nunca renderizar como HTML), recorrência e regras do card.
- **Seguidores, duplicação e links diretos:** seguidores têm rota própria (sem sobrescrever pelo
  editor). Duplicação/modelos reiniciam checklist, conclusão e seguidores. Links diretos usam
  `?quadro=<id>&card=<id>`.
- **Vínculo card × lead (`kanban_universal.vinculo_entidade`):** `CardVinculo` (`podeVincular`)
  atua fora do formulário e atualiza `updatedAt` sem remontar o rascunho.
- **Menções, e-mails e relatório:** menções exibem chips removíveis e enviam IDs em `mencionados`;
  preferências em `EmailPreferences`. `BoardReport` consome histórico e `/metricas` do backend.
- **Prazo de entrega:** data de calendário sem conversão UTC que troque o dia.

## Tempo real e armadilhas conhecidas

- Preserve `KanbanRealtimeProvider` e `useKanbanEvents` no `KanbanLayout` (sem polling periódico).
  Em conflito de `expectedUpdatedAt`, ofereça recarregar sem apagar o rascunho.
- **Armadilhas conhecidas:**
  1. `duplicateCard(modelo)` espera booleano `modelo` (`false`/`true`), **nunca** o objeto `card`.
  2. Ao atualizar `editor` fora do submit (ex.: `onFollow`, `changeLink`), **preserve
     `editorRevision`** para não remontar o `CardEditor` e apagar rascunhos.
  3. Evite regras sem `@layer` em `kanban.css` / `light-theme.css` que sobrescrevam utilitários
     Tailwind de títulos ou badges de WIP.
  4. Não misture o vínculo moderno (`PUT /kanban/cards/:id/vinculo` via `CardVinculo`) com o legado
     `dadosExtras.leadId`.
