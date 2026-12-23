# Decisões Arquiteturais (Mini-ADRs) — Flow CRM Frontend

Decisões intencionais que **não devem ser revertidas** em refatorações sem solicitação explícita.

## ADR-01: `ConfirmationDialog` usa `<dialog>` nativo na top layer

- **Por quê:** o `CardEditor` do Kanban usa `<dialog>` nativo; confirmações baseadas em portais
  comuns (`z-index`) ficariam atrás do editor. A top layer garante empilhamento correto em todos os
  fluxos.
- **Referência:** `src/components/confirmation-dialog.jsx`, `src/components/ui/native-dialog.jsx`.

## ADR-02: Formulários em edição não usam `updatedAt` como `key`

- **Por quê:** revalidações em segundo plano e eventos Socket.IO atualizam `updatedAt` enquanto o
  usuário digita. Usar `updatedAt` como `key` remontaria o formulário e apagaria o rascunho.
- **Como funciona:** remontagens explícitas usam um contador/revisão (`editorRevision` ou versão do
  formulário), acionado apenas quando o usuário pede “Carregar versão atual”.

## ADR-03: Formulário público (`/f/:token`) monta em árvore isolada em `src/main.jsx`

- **Por quê:** visitantes anônimos não podem disparar `GET /auth/session`, enviar cookies da conta
  autenticada ou herdar cache React Query do tenant.
- **Como funciona:** `src/main.jsx` ramifica por rota para `FormularioPublicoApp` com
  `credentials: 'omit'` e metas `no-referrer`/`noindex` antes da primeira chamada.

## ADR-04: Sessões `tenant` e `admin` são completamente independentes

- **Por quê:** um usuário `MASTER` pode operar `/admin` e um tenant no mesmo navegador sem um logout
  ou erro de bootstrap derrubar a outra área.
- **Referência:** `src/hooks/create-auth-session.js`, `src/hooks/useAuth.js`,
  `src/hooks/use-admin-auth.js`.

## ADR-05: `createAuthSession` normaliza `userId` → `user.id`

- **Por quê:** a API devolve `userId` na sessão real, enquanto componentes internos leem `user.id`.
  Centralizar a normalização na camada de sessão evita bugs silenciosos em filtros, permissões e
  atribuições.

## ADR-06: Navegação lateral escura nos dois temas e `AuthShell` com `.dark` local

- **Por quê:** identidade visual aprovada do produto. A `AppSidebar` preserva a mesma paleta
  escura nos modos claro e escuro; o painel de apresentação do login mantém `.dark` local.
- **Referência:** `src/styles/light-theme.css`, `src/modules/auth/components/auth-shell.jsx`.

## ADR-07: CRM e Kanban nunca se importam diretamente

- **Por quê:** evita acoplamento circular e permite contratar/habilitar módulos separadamente.
- **Como funciona:** o Quadro Comercial mora em `/crm/negocios` (visão Quadro de Negócios; o caminho
  antigo `/kanban/pipeline/:quadroRef` redireciona), a galeria navega via URL (`board-modo.js`) e o
  quadro recebe o socket compartilhado pelo `Outlet` context do `KanbanLayout`, só reaproveitado como
  pai da rota.

## ADR-08: Forecast e Assertividade nunca recalculam métricas nem trocam `null` por `0`

- **Por quê:** arredondamentos, fusos horários e campos sem valor/permissão são resolvidos no
  backend; mostrar `R$ 0` ou `0%` quando o valor é `null` distorce a decisão executiva.
- **Referência:** `src/modules/crm/lib/forecast-vista.js`,
  `src/modules/crm/lib/assertividade-vista.js`.
