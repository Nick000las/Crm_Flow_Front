---
name: new-screen
description: Runbook passo a passo para criar uma nova tela, página ou funcionalidade do zero no frontend React do Flow CRM seguindo padrões de rota, acesso, carregamento, formulários, tutoriais Driver.js e testes. Para editar telas existentes de CRM ou Kanban, prefira a skill do módulo.
---

# Runbook: Criar Nova Tela ou Funcionalidade

Use esta skill sempre que o usuário pedir uma nova página, fluxo ou seção no frontend. Antes de
escrever código, consulte o [Índice de Arquivos](../../references/project-index/INDEX.md) e os
templates canônicos em `examples/`.

## Templates prontos (`examples/`)

- [Página com PageHeader, skeleton, erro e toast](examples/page-template.md)
- [Modal com formulário validado e bloqueio durante envio](examples/form-dialog-template.md)
- [Camada `.api.js` pura + hook TanStack Query](examples/api-module-template.md)

## Passo a passo

1. **Definir o lar da funcionalidade**
   - Coloque o código em `src/modules/<modulo>/{api,hooks,lib,components,pages}` (consulte
     [codebase-map.md](../../references/codebase-map.md)).
   - Escreva um `@file` específico (nunca genérico) no topo de cada arquivo novo em `src/`.
   - Mantenha regras puras em `lib/` e transporte puro em `api/*.api.js` (sem imports de UI).
2. **Registrar rota e visibilidade**
   - Adicione a rota em `src/routes/(app)/app.routes.jsx` (ou `(admin)/admin.routes.jsx`), usando
     `RequireRole` quando restrita a gestão, e a tela em `src/lib/telas.jsx` (`<Tela de={TELAS.x} />`).
   - Registre a página em `src/lib/modules-registry.js` (com `roles`, `feature` e `ativoEm` se
     houver subrotas) — nunca hardcode links na `AppSidebar`.
   - Consulte [navigation-and-access.md](../../patterns/navigation-and-access.md) e
     [api-contracts.md](../../references/api-contracts.md).
3. **Estruturar a tela com componentes compartilhados**
   - Cabeçalho com `PageHeader` (`eyebrow` neutro, `title`, `description`, `actions`).
   - Carregamento inicial com `AsyncContent` + skeleton adequado (`TableSkeleton`, `CardGridSkeleton`,
     `FormSkeleton`, `MetricsSkeleton` ou `BoardSkeleton`).
   - Trate `isAccessError(erro)` com `AcessoIndisponivel`, demais falhas com `ApiErrorAlert`, estado
     vazio com `EmptyState` e feedback transitório com `StatusToast`.
   - Use apenas controles de `src/components/ui/` e tokens semânticos de `src/index.css`.
4. **Formulários e ações destrutivas**
   - Use `Form noValidate`, valide com `src/lib/form-validation.js`, mova foco com
     `focusFirstInvalidField` e exiba erros com `FieldError` (ou `CampoForm`).
   - Ações de exclusão/bloqueio usam `Button variant="destructive"` + `ConfirmationDialog`.
   - Botões assíncronos usam `loading` e `loadingText` com estado próprio da operação.
5. **Integrar tutorial interativo (Driver.js)**
   - Adicione `data-tour="<tela>-<regiao>"` nos pontos-chave da nova tela.
   - Registre o tour em `src/lib/tours.js` (`TOURS` + `resolveTourForRoute`) e cubra a rota em
     `src/lib/tours.test.js` (ver [interactive-tours.md](../../patterns/interactive-tours.md)).
6. **Atualizar índice, testar e validar**
   - Rode `pnpm index:update` para registrar os novos arquivos em `references/project-index/`.
   - Crie testes unitários (`*.test.js`, ver [testing-frontend](../testing-frontend/SKILL.md)) para
     qualquer regra pura em `lib/`.
   - Rode `pnpm lint:fix` (ou `bash .agents/skills/flow-frontend/scripts/check-changed.sh`) e valide
     com `pnpm check`.
   - Verifique: modos Claro e Escuro, teclado (`Tab`/`Esc`/`Enter`), vazio/loading/erro e mobile.
