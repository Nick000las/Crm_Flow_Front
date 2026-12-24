# Índice de Navegação para IAs — Flow CRM Frontend

Ponto de localização rápida de **arquivos reais de código**, **skills** e **design patterns**.
**Regra de economia de contexto:** antes de rodar `find`/`grep` amplo ou ler pastas inteiras, abra o
slice correspondente em [references/project-index/INDEX.md](references/project-index/INDEX.md) para
ir direto ao arquivo exato (todos os arquivos de produção em `src/` mapeados com `@file`).

## 1. Localizar arquivos do projeto (Project Index particionado)

| Área do código                                                        | Índice de arquivos (1 linha/arquivo)                                          | Mapa rápido de rotas                                                                                                                               |
| --------------------------------------------------------------------- | ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Rotas, `components/ui`, `components`, `hooks`, `lib`, `services`, PWA | [core-and-shared.md](references/project-index/core-and-shared.md)             | `main.jsx`, `app.jsx`, `routes/`                                                                                                                   |
| Shell, Dashboard, Auth, Conta, Notificações, Admin Master             | [shell-auth-admin.md](references/project-index/shell-auth-admin.md)           | `/login`, `/dashboard`, `/configuracoes`, `/admin/*`                                                                                               |
| Atendimento (Inbox, Templates, Configurações, Canais e Uso de IA)     | [atendimento.md](references/project-index/atendimento.md)                     | `/atendimento/inbox`, `/atendimento/templates`, `/atendimento/configuracoes`, `/atendimento/canais`, `/atendimento/uso-ia`                         |
| Financeiro (Lançamentos, Fluxo, Contas, Comissões e Categorias)       | [financeiro.md](references/project-index/financeiro.md)                       | `/financeiro/lancamentos`, `/financeiro/fluxo`, `/financeiro/contas`, `/financeiro/conciliacao`, `/financeiro/comissoes`, `/financeiro/categorias` |
| Kanban nativo (galeria, quadro, gestão, cards, lote, realtime)        | [kanban.md](references/project-index/kanban.md)                               | `/kanban`, `/kanban?quadro=:id`, `/kanban/quadros`                                                                                                 |
| CRM — Páginas, APIs (`.api.js`), Hooks e Libs puras                   | [crm-core.md](references/project-index/crm-core.md)                           | `/crm`, `/crm/forecast`, `/crm/importar`, `/f/:token`                                                                                              |
| CRM — Componentes operacionais (Leads, Quadro, Forecast, etc.)        | [crm-components.md](references/project-index/crm-components.md)               | `/crm/leads/:id`, `/kanban/pipeline/:ref`                                                                                                          |
| CRM — Componentes das 14 seções de Configurações                      | [crm-config-components.md](references/project-index/crm-config-components.md) | `/crm/configuracoes/:secao`                                                                                                                        |

> Índice completo de rotas (URL → Página) em [project-index/INDEX.md](references/project-index/INDEX.md).
> Ao criar, mover ou apagar arquivos em `src/`, rode `pnpm index:update`.

## 2. Roteamento por tarefa (Skill + Patterns + Referências)

| Se a tarefa envolve…                              | Skill                                                | Patterns / Referências                                                                                                  |
| ------------------------------------------------- | ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Criar nova tela/funcionalidade do zero            | [new-screen](skills/new-screen/SKILL.md)             | [page-template.md](skills/new-screen/examples/page-template.md) · [patterns/INDEX.md](patterns/INDEX.md)                |
| Revisar PR ou auditar UX/código/segurança         | [pr-review](skills/pr-review/SKILL.md)               | [decisions.md](references/decisions.md) · [api-contracts.md](references/api-contracts.md)                               |
| Escrever ou depurar testes (`node --test`, E2E)   | [testing-frontend](skills/testing-frontend/SKILL.md) | [test-templates.md](skills/testing-frontend/examples/test-templates.md)                                                 |
| Alterar tela/componente existente (geral)         | [flow-frontend](skills/flow-frontend/SKILL.md)       | [patterns/INDEX.md](patterns/INDEX.md) · [design-context.md](references/design-context.md)                              |
| Tema Claro/Escuro, tokens, `ui/`, tipografia      | [flow-frontend](skills/flow-frontend/SKILL.md)       | [ui-and-theming.md](patterns/ui-and-theming.md) · [design-context.md](references/design-context.md)                     |
| Formulários, validação, campos e rascunhos        | [flow-frontend](skills/flow-frontend/SKILL.md)       | [forms-and-validation.md](patterns/forms-and-validation.md)                                                             |
| Modais, Sheets e confirmações destrutivas         | [flow-frontend](skills/flow-frontend/SKILL.md)       | [dialogs-and-confirmations.md](patterns/dialogs-and-confirmations.md)                                                   |
| Skeletons, loading, toasts, `Promise.all`         | [flow-frontend](skills/flow-frontend/SKILL.md)       | [loading-and-async.md](patterns/loading-and-async.md)                                                                   |
| Animações (`motion/react`) ou arraste (`dnd-kit`) | [flow-frontend](skills/flow-frontend/SKILL.md)       | [motion-and-drag.md](patterns/motion-and-drag.md)                                                                       |
| Menus, rotas, permissões, flags e atalhos         | [flow-frontend](skills/flow-frontend/SKILL.md)       | [navigation-and-access.md](patterns/navigation-and-access.md) · [api-contracts.md](references/api-contracts.md)         |
| Tutoriais interativos (Driver.js)                 | [flow-frontend](skills/flow-frontend/SKILL.md)       | [interactive-tours.md](patterns/interactive-tours.md)                                                                   |
| CRM (Leads, Campos, Regras, LGPD, CNPJ)           | [crm-module](skills/crm-module/SKILL.md)             | [leads-and-fields.md](skills/crm-module/references/leads-and-fields.md)                                                 |
| CRM (Pipelines, Oportunidades, Quadro Comercial)  | [crm-module](skills/crm-module/SKILL.md)             | [pipelines-and-board.md](skills/crm-module/references/pipelines-and-board.md)                                           |
| CRM (Forecast, Assertividade, Ciclo de vida)      | [crm-module](skills/crm-module/SKILL.md)             | [forecast.md](skills/crm-module/references/forecast.md)                                                                 |
| CRM (Formulários FM1–FM6 e `/f/:token`)           | [crm-module](skills/crm-module/SKILL.md)             | [forms-public.md](skills/crm-module/references/forms-public.md)                                                         |
| Kanban nativo (Galeria, Quadro, Cards, Lote)      | [kanban-module](skills/kanban-module/SKILL.md)       | [state-api-and-realtime.md](patterns/state-api-and-realtime.md) · [motion-and-drag.md](patterns/motion-and-drag.md)     |
| Financeiro (Lançamentos, Baixas, Contas, Fluxo)   | [financeiro](skills/financeiro/SKILL.md)             | [financeiro.md](references/project-index/financeiro.md) · [forms-and-validation.md](patterns/forms-and-validation.md)   |
| Assinaturas (Ciclo, Clientes, Planos, Cupons)     | [flow-frontend](skills/flow-frontend/SKILL.md)       | [assinaturas.md](references/assinaturas.md) · [índice](references/project-index/assinaturas.md)                         |
| Regras do tenant (comissões e assinaturas)        | [financeiro](skills/financeiro/SKILL.md)             | [regras-do-tenant.md](references/regras-do-tenant.md) · [regras.md](references/project-index/regras.md)                 |
| Roteiro do assistente de onboarding (M8.4)        | [flow-frontend](skills/flow-frontend/SKILL.md)       | [roteiro-do-assistente.md](references/roteiro-do-assistente.md)                                                         |
| Equipe da empresa, convite e sessão (U1)          | [auth-and-admin](skills/auth-and-admin/SKILL.md)     | [equipe-da-empresa.md](references/equipe-da-empresa.md)                                                                 |
| Alertas internos da equipe e resumo diário (M8.3) | [flow-frontend](skills/flow-frontend/SKILL.md)       | [alertas-da-equipe.md](references/alertas-da-equipe.md) · [navigation-and-access.md](patterns/navigation-and-access.md) |
| Login, Sessão, MFA, Recuperação, Admin            | [auth-and-admin](skills/auth-and-admin/SKILL.md)     | [api-contracts.md](references/api-contracts.md) · [module-integration.md](references/module-integration.md)             |
| PWA, Service Worker, mobile e E2E                 | [pwa-and-mobile](skills/pwa-and-mobile/SKILL.md)     | [docs/pwa.md](../docs/pwa.md)                                                                                           |

## 3. Catálogo e comandos essenciais

- **Skills:** [flow-frontend](skills/flow-frontend/SKILL.md) · [new-screen](skills/new-screen/SKILL.md) · [pr-review](skills/pr-review/SKILL.md) · [testing-frontend](skills/testing-frontend/SKILL.md) · [crm-module](skills/crm-module/SKILL.md) · [kanban-module](skills/kanban-module/SKILL.md) · [auth-and-admin](skills/auth-and-admin/SKILL.md) · [financeiro](skills/financeiro/SKILL.md) · [pwa-and-mobile](skills/pwa-and-mobile/SKILL.md)
- **Referências:** [project-index/INDEX.md](references/project-index/INDEX.md) · [codebase-map.md](references/codebase-map.md) · [design-context.md](references/design-context.md) · [module-integration.md](references/module-integration.md) · [api-contracts.md](references/api-contracts.md) · [decisions.md](references/decisions.md)
- **Automação:** [hooks.json](hooks.json) (`post-edit-lint` ativo) · [check-changed.sh](skills/flow-frontend/scripts/check-changed.sh)
- **Comandos na raiz:** `pnpm index:update` · `pnpm lint:fix` · `pnpm lint` · `pnpm test` · `pnpm build` · `pnpm check` · `pnpm test:e2e` ([PADRAO_DE_CODIGO.md](../PADRAO_DE_CODIGO.md)).
