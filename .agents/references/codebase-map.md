# Mapa da Base de Código — Flow CRM Frontend

Referência rápida de arquitetura, camadas e componentes-modelo. Para o **catálogo completo arquivo
por arquivo de `src/`** (gerado automaticamente por `pnpm index:update`), consulte
[project-index/INDEX.md](project-index/INDEX.md).

## Camadas em `src/`

| Caminho              | Responsabilidade                                                                                                                                                                                                                                                                  |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/main.jsx`       | Bootstrap raiz: escolhe árvore pública (`/f/:token` → `FormularioPublicoApp`) ou SPA autenticada (`QueryClientProvider`, `BrowserRouter`, `AuthProvider`, `AdminAuthProvider`, `ThemeProvider`, `MotionConfig`)                                                                   |
| `src/index.css`      | Tokens semânticos (`:root` e `.dark`), tipografia, cursor, áreas seguras e imports de `motion.css`, `light-theme.css`, `driver-theme.css`                                                                                                                                         |
| `src/components/ui/` | Primitivos compartilhados (`Button`, `Input`, `Textarea`, `Select`, `NativeSelect`, `Checkbox`, `Radio`, `Form`, `Card`, `Dialog`, `Sheet`, `Tabs`, `Table`, `NativeDialog`, `control-styles.js`)                                                                                 |
| `src/components/`    | Blocos compostos (`PageHeader`, `SectionIntro`, `EmptyState`, `LoadingState`, `AsyncContent`, `*Skeleton`, `StatusToast`, `ApiErrorAlert`, `FieldError`, `ConfirmationDialog`, `AcessoIndisponivel`, `SessionRecovery`, `SkipLink`, `ThemeToggle`, `motion/*`)                    |
| `src/hooks/`         | Infraestrutura de estado compartilhado (`create-auth-session.js`, `useAuth.js`, `use-admin-auth.js`, `use-theme.js`, `use-tour.js`, `use-global-shortcuts.js`, `use-delayed-loading.js`, `use-dialog-open-transition.js`, `use-bounded-native-drag.js`, `use-visivel-uma-vez.js`) |
| `src/lib/`           | Funções puras globais (`modules-registry.js`, `acesso.js`, `roles.js`, `form-validation.js`, `keyboard-shortcuts.js`, `drag-bounds.js`, `tours.js`, `query-client.js`, `contraste.js`, `telas.jsx`, `monitoramento*.js`)                                                          |
| `src/services/`      | Transporte HTTP (`api.js`, `api-error.js`, `session.js`, `content-disposition.js`)                                                                                                                                                                                                |
| `src/pwa/`           | Service worker, estado online/offline e banner/seção de instalação                                                                                                                                                                                                                |
| `deploy/`            | `Caddyfile` da produção em VM (compose, scripts e guia no repositório do back)                                                                                                                                                                                                    |
| `e2e/`, `e2e-real/`  | Playwright com API simulada e com o back real                                                                                                                                                                                                                                     |
| `src/routes/`        | Árvore de rotas: `app-routes.jsx`, `require-role.jsx`, `(auth)/`, `(app)/`, `(admin)/`                                                                                                                                                                                            |

## Módulos de produto (`src/modules/`)

| Módulo           | Estrutura interna                                                                                                                                                                              | Destino principal                                                                                    |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `shell/`         | `AppShell`, `AppSidebar`, `AccountMenu`, `CommandPalette`, `ShortcutsHelpDialog`                                                                                                               | Casca autenticada do tenant                                                                          |
| `dashboard/`     | `DashboardPage`                                                                                                                                                                                | `/dashboard`                                                                                         |
| `agenda/`        | páginas, `components/`, `lib/` (grade e calendário)                                                                                                                                            | `/agenda`                                                                                            |
| `atendimento/`   | inbox, configurações em 6 grupos (`lib/secoes-configuracoes.js`), métricas, uso de IA                                                                                                          | `/atendimento/*`                                                                                     |
| `auth/`          | `AuthShell`, `Login`, `VerificationCode`, `PasswordRecovery`                                                                                                                                   | `/login`                                                                                             |
| `configuracoes/` | `ConfiguracoesPage`, `AppearanceSection`, `AccountSection`, `MfaSection`                                                                                                                       | `/configuracoes`                                                                                     |
| `admin/`         | `AdminShell`, `AdminLoginPage`, `TenantsPage`, `TenantDetailPage`, diálogos e seções                                                                                                           | `/admin`, `/admin/tenants/:tenantId`                                                                 |
| `notificacoes/`  | `SinoNotificacoes`, `api/`, `hooks/`, `lib/notificacoes.js`                                                                                                                                    | Rodapé do Rail / cabeçalho mobile                                                                    |
| `kanban/`        | `KanbanLayout`, `KanbanRealtimeProvider`, `BoardsGalleryPage`, `KanbanPage`, `CardEditor`, `BoardFilters`, `BulkCardActions`, `BoardReport`, `TeamMemberPicker`                                | `/kanban`, `/kanban?quadro=:id`                                                                      |
| `crm/`           | `LeadsPage`, `LeadSheet`, `NegociosPage`, `QuadroPage`, `ForecastPage`, `ImportarPage`, `ConfiguracoesCrmPage`, `FormularioPublicoPage`, `api/`, `hooks/`, `lib/`, `query-keys.js`, `rotas.js` | `/crm`, `/crm/forecast`, `/crm/importar`, `/crm/configuracoes/:secao?`, `/crm/negocios`, `/f/:token` |

## Cheatsheet de imports mais usados

| Necessidade                     | Import exato                                                                                                                                                                                                                                                                                                             |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Validação de formulário e foco  | `import { validateRequired, validateEmail, validateMinLength, validateExactDigits, validatePasswordMatch, focusFirstInvalidField } from '@/lib/form-validation';`                                                                                                                                                        |
| Erros de API e acesso `403`     | `import { ApiError, getFieldError, isAbortError, isAccessError, toApiError } from '@/services/api';`                                                                                                                                                                                                                     |
| Acesso por papel, módulo e flag | `import { podeVer, temFeature, paginaVisivel } from '@/lib/acesso';` e `modulosVisiveis` de `@/lib/modules-registry`                                                                                                                                                                                                     |
| Sessão tenant / master          | `import { useAuth } from '@/hooks/useAuth';` · `import { useAdminAuth } from '@/hooks/use-admin-auth';`                                                                                                                                                                                                                  |
| Carregamento, skeletons e toast | `import { AsyncContent, BoardSkeleton, TableSkeleton, CardGridSkeleton, FormSkeleton, MetricsSkeleton } from '@/components/loading-skeletons';` · `StatusToast` de `@/components/status-toast` · com a forma da tela (`CabecalhoSkeleton`, `ListaSkeleton`, `AgendaSkeleton`…) de `@/components/loading-skeletons-telas` |
| Confirmações e feedback         | `ConfirmationDialog` de `@/components/confirmation-dialog` · `ApiErrorAlert` de `@/components/api-error-alert` · `FieldError` de `@/components/field-error`                                                                                                                                                              |
| Tutoriais Driver.js             | `import { useTour } from '@/hooks/use-tour';` · `TOURS` de `@/lib/tours`                                                                                                                                                                                                                                                 |
| Contratos CRM e query keys      | `CRM_FEATURES`, `PAPEIS_GESTAO` de `@/modules/crm/constants` · `crmKeys` de `@/modules/crm/query-keys`                                                                                                                                                                                                                   |

## Componentes-modelo de referência

Antes de criar um padrão novo, inspire-se nestes arquivos reais:

- **Confirmação destrutiva simples:** `src/components/confirmation-dialog.jsx`
- **Confirmação destrutiva digitada:** `src/modules/admin/components/delete-tenant-dialog.jsx`
- **Estado vazio:** `src/components/empty-state.jsx`
- **Carregamento com skeleton sem flicker:** `src/components/loading-skeletons.jsx` + `src/hooks/use-delayed-loading.js`
- **Toast flutuante de status:** `src/components/status-toast.jsx`
- **Editor completo em modal nativo:** `src/modules/kanban/components/card-editor.jsx`
- **Seletor paginado de equipe:** `src/modules/kanban/components/team-member-picker.jsx`
- **Testes de contrato de UI:** `src/components/ui/components.test.js`
