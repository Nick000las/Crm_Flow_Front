---
name: kanban
description: Kanban nativo no frontend (galeria, quadro, cards, equipe, fluxo, lote, arquivados, relatório e tempo real). Usar em src/modules/kanban/; o quadro de negócios do CRM está em vendas.
---

# Kanban

## Regras

Quadros:

- Criar, configurar e excluir quadro fica no menu "⋯" da galeria `/kanban`, para DONO e MASTER.
- Não mostre a equipe na tela do quadro; só nos seletores de responsável.
- Modelo de quadro só vale na criação: manda `colunasIniciais` e define a categoria (`boardType`), que não é perguntada e o back não deixa mudar depois.
- Quem cria entra uma única vez como `editor`.
- Guarde os ids da equipe no estado do formulário, nunca só nos marcados visíveis: filtrar ou paginar não perde escolha.

Uso:

- Use `board.canEdit`: o leitor consulta tudo e não recebe controle de escrita nem lote.
- Clicar no card abre o editor; as ações rápidas ficam no "⋯".
- Card que chega à coluna final com prazo em aberto pergunta se conclui o prazo (`lib/conclusao-do-prazo.js`).
- Limite WIP avisa e não bloqueia.
- Lote vai até 100 cards e manda `expectedUpdatedAt` de cada um.
- Arquivar é reversível e volta ao fim da coluna.
- Anexo é baixado, nunca exibido como HTML; arquivo grande vira link.
- Prazo é data de calendário: não converta para UTC.
- "Há quanto tempo na etapa" vem do back (`etapaDesde`).

Editor e tempo real:

- Preserve o rascunho ao trocar de aba, ao receber evento e no conflito; confirme antes de descartar.
- Use `KanbanRealtimeProvider` e `useKanbanEvents`, sem consulta periódica.
- Preserve `dadosExtras` inteiro ao salvar, para não perder dado de card antigo.
- Seguidores têm rota própria: não os mande pelo editor.

## Exemplar

- Página e recarga paralela: `src/modules/kanban/pages/kanban-page.jsx`
- Eventos: `src/modules/kanban/hooks/use-kanban-events.js`
- Regra pura: `src/modules/kanban/lib/flow.js`

## Armadilhas

- Ao mudar `editor` fora do salvar (seguir, vínculo), mantenha `editorRevision`, senão o rascunho some.
- `duplicateCard(modelo)` recebe `true` ou `false`, nunca o card.
- O vínculo com pessoa é o de `CardVinculo`; `dadosExtras.leadId` é legado, não misture.
- CSS sem `@layer` em `kanban.css` vence o Tailwind.
- O módulo no back se chama `kanban_universal`.

## Validar

- `node --test "src/modules/kanban/**/*.test.js"` e `pnpm test:e2e kanban`.
- Teste como editor e leitor, com duas abas abertas e o editor com rascunho.
