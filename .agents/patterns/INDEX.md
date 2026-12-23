# Catálogo de Design Patterns — Flow CRM Frontend

Cada arquivo abaixo define um contrato reutilizável do projeto (≤ 120 linhas) no formato padrão:
**Objetivo · Quando usar · Invariantes · Referência real · Anti-padrões**.

| Pattern                                                      | Escopo principal                                                                                                                   |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| [ui-and-theming.md](ui-and-theming.md)                       | Tokens OKLCH, temas Claro/Escuro, tipografia, controles `@/components/ui`, `Card`, `Table`, `PageHeader`, `SectionIntro`, `cursor` |
| [forms-and-validation.md](forms-and-validation.md)           | `Form`, `noValidate`, `FieldError`, `CampoForm`, `focusFirstInvalidField`, Enter/`Ctrl+Enter`, preservação de rascunhos            |
| [dialogs-and-confirmations.md](dialogs-and-confirmations.md) | `ConfirmationDialog` (top-layer), `ModalPresence`, `NativeDialog`, `Dialog`/`Sheet`, `useDialogOpenTransition`, exclusões          |
| [loading-and-async.md](loading-and-async.md)                 | `AsyncContent`, skeletons, `useDelayedLoading`, `LoadingState`, `Button loading`, `StatusToast`, `Promise.all` e concorrência      |
| [motion-and-drag.md](motion-and-drag.md)                     | `MotionConfig`, tokens de tempo, `reducedMotion`, `drag-bounds.js`, `dnd-kit` e arraste nativo limitado                            |
| [navigation-and-access.md](navigation-and-access.md)         | `modules-registry.js`, `podeVer`/`temFeature`, `RequireRole`, `SkipLink`, `CommandPalette`, atalhos globais                        |
| [state-api-and-realtime.md](state-api-and-realtime.md)       | `useAuth`/`useAdminAuth`, `authApi`, React Query `crmKeys`, `ApiErrorAlert`, Socket.IO e reconciliação                             |
| [interactive-tours.md](interactive-tours.md)                 | Driver.js sob demanda: `tours.js`, `data-tour`, `useTour`, tema próprio e suspensão de atalhos                                     |

Voltar ao [Índice Geral](../INDEX.md).
