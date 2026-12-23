---
name: flow-frontend
description: Hub principal para editar, padronizar e validar código no frontend React do Flow CRM. Use em alterações gerais de UI, componentes compartilhados ou quando precisar rotear para patterns e skills específicas. Para criar telas novas do zero, prefira new-screen; para revisar entregas/PRs, prefira pr-review; não rege o backend.
---

# Hub do Frontend Flow CRM

Use esta skill para orientar alterações gerais no frontend (`React 19`, `JavaScript/JSX`, `Vite`,
`Tailwind 4`, `Base UI/shadcn`, `TanStack Query`, alias `@/`). Não introduza TypeScript nem outro
framework como parte de uma tarefa funcional.

## Fluxo recomendado antes de editar

1. Consulte o [Índice de Navegação](../../INDEX.md) e abra **apenas** o slice de arquivos da área
   em [project-index/INDEX.md](../../references/project-index/INDEX.md) — evite varrer `src/` com
   `find`/`grep` amplo.
2. Em decisões visuais, leia [design-context.md](../../references/design-context.md) e
   [ui-and-theming.md](../../patterns/ui-and-theming.md).
3. Em mudanças que cruzam módulos, sessão ou permissões, leia
   [module-integration.md](../../references/module-integration.md) e
   [api-contracts.md](../../references/api-contracts.md).
4. Para arquitetura e componentes-modelo, consulte [codebase-map.md](../../references/codebase-map.md)
   e [decisions.md](../../references/decisions.md).

## Skills especializadas (carregue conforme a área)

- **Workflows:** [new-screen](../new-screen/SKILL.md) (criar telas do zero) ·
  [pr-review](../pr-review/SKILL.md) (revisar código/UX/segurança) ·
  [testing-frontend](../testing-frontend/SKILL.md) (testes `node --test`, `jsdom` e Playwright).
- **Módulos:** [crm-module](../crm-module/SKILL.md) · [kanban-module](../kanban-module/SKILL.md) ·
  [auth-and-admin](../auth-and-admin/SKILL.md) · [pwa-and-mobile](../pwa-and-mobile/SKILL.md).

## Checklist rápido de padrões obrigatórios

Verifique os contratos completos em [patterns/INDEX.md](../../patterns/INDEX.md):

- **UI e temas:** controles de `src/components/ui/`, `Geist Variable` + `tabular-nums`, tokens
  semânticos de `src/index.css`, `SectionIntro`, `cursor: pointer` (`data-interactive="true"`).
- **Formulários:** `Form` com `noValidate`, `src/lib/form-validation.js`, `focusFirstInvalidField`,
  `FieldError`, preservação de rascunhos.
- **Modais e exclusões:** `ConfirmationDialog` (top layer), `ModalPresence`, bloqueio durante envio.
- **Carregamento e feedback:** `AsyncContent` + skeletons, `LoadingState`, `Button loading`,
  `StatusToast`, `Promise.all` para leituras independentes.
- **Motion, arraste e tours:** `MotionConfig`, `drag-bounds.js`, `data-tour` + `src/lib/tours.js`.
- **Arquitetura e `@file`:** todo arquivo em `src/` tem `@file` descrevendo sua responsabilidade real
  (ao tocar em um arquivo com `@file` genérico, melhore a descrição); `.api.js` sem imports de UI
  ([PADRAO_DE_CODIGO.md](../../../PADRAO_DE_CODIGO.md)).

## Validação e manutenção

Execute os comandos na raiz do repositório (`package.json`):

1. Se criou, moveu, renomeou ou melhorou `@file` em `src/`: rode `pnpm index:update`.
2. Durante a iteração: [check-changed.sh](scripts/check-changed.sh)
   (`bash .agents/skills/flow-frontend/scripts/check-changed.sh <arquivos>`).
3. Antes de concluir: `pnpm lint:fix`, `pnpm test`, `pnpm build` (ou `pnpm check`).
4. Em merges/rebases, confira providers, `authApi`, rotas, permissões, MFA e administração;
   registre o que não pôde ser validado com a API real.
5. Em confirmações destrutivas, verifique no navegador: cancelar sem mutar, confirmar uma vez,
   tentativa após erro, bloqueio durante envio, teclado/foco e abertura sobre outro modal.

## Evolução das skills e patterns

- Atualize o pattern ou skill certa na mesma entrega quando um padrão reutilizável mudar, respeitando
  os limites (`SKILL.md ≤ 180 linhas`, `pattern ≤ 120 linhas`, validados em
  `tooling/agents-integrity.test.js`). Nunca anexe tópicos soltos fora de seção.
