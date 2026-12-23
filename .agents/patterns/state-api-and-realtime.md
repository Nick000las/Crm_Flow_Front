# Pattern: Estado, API, Sessão e Tempo Real

## Objetivo

Unificar transporte autenticado, isolamento entre empresas/áreas, cache React Query e sincronização
Socket.IO sem vazamento de dados ou refreshes concorrentes.

## Quando usar

Ao criar chamadas HTTP, hooks React Query, fluxos de sessão ou ouvintes de eventos em tempo real.

## Invariantes

- **Cliente HTTP único:** use sempre `authApi` vindo de `useAuth()` (tenant) ou `useAdminAuth()`
  (master). Nunca crie `fetch` paralelo com tokens manuais ou lógica própria de refresh.
- **Camada `.api.js` pura:** arquivos `src/modules/**/*.api.js` tratam apenas endpoints e contratos
  (ESLint bloqueia imports de React, componentes, páginas ou hooks).
- **Sessões e cache isolados:**
  - Sessões tenant e master são independentes (cookies httpOnly próprios; tokens nunca vão para
    `localStorage`).
  - `createAuthSession` normaliza `userId` do backend para `user.id` e limpa o `queryClient`
    compartilhado ao entrar, restaurar ou sair (nunca reaproveita dados do tenant anterior).
  - Descarte respostas de revisões antigas de sessão após logout/novo login. Falha de rede/5xx no
    bootstrap tenta 3 vezes (`300`, `1000`, `2000 ms`) e cai em `SessionRecovery` sem deslogar.
- **Contratos de transporte e erro:**
  - `src/services/api.js` envia `credentials: 'include'` (exceto `/public` em `/f/:token`, que usa
    `credentials: 'omit'`). `VITE_API_URL` define a origem pública do backend (HTTP e Socket.IO).
  - `authApi.upload` usa `FormData` sem fixar boundary; `authApi.download` devolve
    `{ blob, filename }`. Erros JSON e binários passam por `ApiError` / `toApiError`.
- **React Query (CRM):** reutilize `crmKeys` (`src/modules/crm/query-keys.js`) e invalide os
  prefixos corretos após mutações. Chaves fora de `lead(id)` (como atividades, histórico e links de
  formulário) devem ser invalidadas explicitamente quando afetadas.
- **Tempo real (Kanban e Quadro Comercial):**
  - Reutilize `KanbanRealtimeProvider` e `useKanbanEvents` (ou o `socket` via `Outlet` no CRM).
  - Eventos invalidam/reconsultam dados pela API — nunca crie polling periódico no Kanban nem abra
    outro socket por componente.
  - Não exiba badge verde “Conectado”; mostre aviso apenas em indisponibilidade real.
- **Tempo real (Inbox do Atendimento, C12):** um socket por tela em `useInboxTempoReal`
  (namespace `/atendimento`, mesma autenticação e reconexão do Kanban). O aviso só traz ids:
  `queriesDoAviso` (`inbox/lib/tempo-real.js`) diz o que invalidar em `inboxKeys`; ao reconectar
  (`connect` seguinte ou `realtime:ready`), relê o prefixo inteiro. Aviso repetido é descartado
  pelo `id`. No E2E, o socket é simulado com `page.routeWebSocket` (`e2e/atendimento-inbox.spec.js`).
- **Etiquetas de conversa (INB-20):** o filtro da lista mora na URL (`?etiquetas=id,id&etiquetasModo=e`),
  lido por `useFiltroPorEtiqueta` e convertido em parâmetros por `parametrosDasEtiquetas`
  (`inbox/lib/etiquetas.js`); `chaveDasEtiquetas` entra na `inboxKeys.lista`. Pôr/tirar etiqueta
  (`useEtiquetasDaConversa`) é otimista no cabeçalho, volta se o back recusar e invalida catálogo, listas
  e cabeçalho. Só DONO/OPERADOR etiquetam e só o DONO gerencia o catálogo (`/atendimento/etiquetas`).
  Etiqueta de conversa não é tag da pessoa do CRM: não misture as duas nas telas nem nos textos.
- **Anamnese pela conversa (S2-E02):** o envio é `POST /atendimento/conversas/:id/formularios` com
  `{ formularioId }` (201 novo, 200 se reaproveitou o de 10 min); a faixa lê `GET .../formularios` e cada
  envio traz `situacao` (`enviada`, `preenchida`, `expirada`, ou `null` sem CRM). A lista de formulários
  é `/crm/formularios/disponiveis`. Regras puras e textos em `inbox/lib/formularios.js` e
  `formularios-textos.js`; API em `inbox/api/formularios.api.js`; a chave é `inboxKeys.formularios`. O
  envio invalida os envios, as mensagens e as listas. Fora da janela de 24 h, o item do menu fica
  desabilitado com o motivo ao lado (nunca só cor).

## Monitoramento de erros

- Só por `relatarErro` (`src/lib/monitoramento.js`); nunca importe `@sentry/*` fora de
  `monitoramento-sentry.js`. Sem `VITE_SENTRY_DSN` nada é enviado; `ApiError` não é relatado.
- Todo evento é remontado e redigido por `monitoramento-limpeza.js` (sem ids, tokens, e-mail, números
  ou texto digitado). Campo novo entra ali, com teste; nunca mande corpo, usuário ou URL crua.

## Referência real no código

- `src/hooks/create-auth-session.js`, `src/services/session.js`, `src/services/api.js`, `src/services/api-error.js`
- `src/modules/crm/query-keys.js`
- `src/modules/kanban/components/kanban-realtime-provider.jsx` e `src/modules/kanban/hooks/use-kanban-events.js`
- `src/modules/atendimento/inbox/hooks/use-inbox-tempo-real.js` e `src/modules/atendimento/inbox/lib/tempo-real.js`

## Anti-padrões

- Persistir access/refresh tokens ou dados de pessoas em `localStorage` ou cache do service worker.
- Confiar em fixtures de teste com `user.id` sem cobrir o payload real `userId` do backend.
- Disparar refresh concorrente entre HTTP e Socket.IO fora do lock de `authApi.refreshAccessToken`.
