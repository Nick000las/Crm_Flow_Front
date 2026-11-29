# Índice do Projeto — Shell, Auth, Dashboard, Conta, Notificações e Admin

> Gerado automaticamente por `pnpm index:update` (50 arquivos).
> Navegação (`shell/`), visão geral (`dashboard/`), login/recuperação (`auth/`), preferências (`configuracoes/`), notificações (`notificacoes/`) e painel master (`admin/`).

## Administração Master (`src/modules/admin/`)

- `src/modules/admin/components/admin-shell.jsx` — `AdminShell` · Casca da área master. Não reusa o 'AppShell' do tenant de propósito: aquele depende do 'useAuth' e do re…
- `src/modules/admin/components/armazenamento-table.jsx` — `ArmazenamentoTable` · Tabela de consumo de armazenamento por empresa na área master ('/admin/armazenamento'), preservando a or…
- `src/modules/admin/components/create-tenant-dialog.jsx` — `CreateTenantDialog` · 'POST /admin/tenants' — provisiona o tenant e a conta do responsável numa tacada só. O Zod do servidor é…
- `src/modules/admin/components/delete-tenant-dialog.jsx` — `DeleteTenantDialog` · 'DELETE /admin/tenants/:id'. Digitar o subdomínio é a trava: é o gesto mais destrutivo da área master e…
- `src/modules/admin/components/modules-checkbox-group.jsx` — `ModulesCheckboxGroup` · Seleção de módulos contratados, compartilhada pela criação e pela edição.
- `src/modules/admin/components/tenant-features-section.jsx` — `TenantFeaturesSection` · 'PUT /admin/tenants/:id/features' substitui o conjunto inteiro de flags ligadas — lista vazia desliga tu…
- `src/modules/admin/components/tenant-identity-section.jsx` — `TenantIdentitySection` · Descarta as chaves que o formulário deixou em branco.
- `src/modules/admin/components/tenant-modules-section.jsx` — `TenantModulesSection` · 'PUT /admin/tenants/:id/modules' substitui a lista inteira; 'DELETE /admin/tenants/:id/modules/:moduleKe…
- `src/modules/admin/components/tenant-status-badge.jsx` — `TenantStatusBadge` · Rótulo e indicador de status; o tema claro aplica superfícies semânticas suaves.
- `src/modules/admin/components/tenant-status-section.jsx` — `TenantStatusSection`
- `src/modules/admin/components/tenants-table.jsx` — `TenantsTable`
- `src/modules/admin/hooks/use-armazenamento.js` — `useArmazenamento` · Hook de leitura de 'GET /admin/armazenamento' na área master, preservando o resumo atual na tela durante…
- `src/modules/admin/hooks/use-contractable-modules.js` — `useContractableModules` · Catálogo de módulos contratáveis.
- `src/modules/admin/hooks/use-feature-catalog.js` — `useFeatureCatalog` · 'GET /admin/features' — catálogo de feature flags que os módulos do back declaram ('{ moduleKey, feature…
- `src/modules/admin/hooks/use-tenant.js` — `useTenant` · 'GET /admin/tenants/:id' — detalhe de um tenant, com 'recarregar()' para as seções chamarem depois de ca…
- `src/modules/admin/hooks/use-tenants.js` — `useTenants` · A rota devolve o array direto dentro do envelope '{ statusCode, data }', e o 'unwrapResponseData' do cli…
- `src/modules/admin/lib/armazenamento-textos.js` — `TEXTOS_ARMAZENAMENTO` · Textos da tela de armazenamento do painel master (B5).
- `src/modules/admin/lib/armazenamento.js` — `LIMITE_AVISO, LIMITE_CHEIO, formatarBytes, nivelDoUso, larguraDaBarra, textoDoPercentual +3` · Funções puras de formatação, classificação de nível de uso e normalização de armazenamento de arquivos n…
- `src/modules/admin/lib/features.js` — `agruparFeaturesPorModulo, mesmoConjunto` · Mesmo conjunto, em qualquer ordem — decide se "Salvar flags" tem o que salvar.
- `src/modules/admin/lib/tenant-status.js` — `TENANT_STATUS_OPTIONS, getTenantStatusLabel, getTenantStatusTone` · Cor de texto base do selo, preservada no tema escuro. O tema claro aplica as superfícies semânticas de s…
- `src/modules/admin/pages/admin-login-page.jsx` — `AdminLoginPage`
- `src/modules/admin/pages/armazenamento-page.jsx` — `ArmazenamentoPage` · Tela de armazenamento de arquivos da área master ('/admin/armazenamento'), somente leitura, exibindo uso…
- `src/modules/admin/pages/tenant-detail-page.jsx` — `TenantDetailPage`
- `src/modules/admin/pages/tenants-page.jsx` — `TenantsPage`

## Autenticação (`src/modules/auth/`)

- `src/modules/auth/components/auth-shell.jsx` — `AuthShell` · Organiza a apresentação e os formulários de autenticação com painel institucional sempre escuro.
- `src/modules/auth/pages/create-password.jsx` — `CreatePassword`
- `src/modules/auth/pages/email-login.jsx` — `EmailLogin`
- `src/modules/auth/pages/mfa-code.jsx` — `MfaCode` · Segundo fator por e-mail. Não recebe 'email': o cookie httpOnly 'mfa_token' emitido por '/auth/login/pas…
- `src/modules/auth/pages/password-recovery.jsx` — `PasswordRecovery`
- `src/modules/auth/pages/password.jsx` — `Password`
- `src/modules/auth/pages/verification-code.jsx` — `VerificationCode`

## Configurações da conta (`src/modules/configuracoes/`)

- `src/modules/configuracoes/components/account-section.jsx` — `AccountSection`
- `src/modules/configuracoes/components/appearance-section.jsx` — `AppearanceSection`
- `src/modules/configuracoes/components/disable-mfa-dialog.jsx` — `DisableMfaDialog` · Desligar o MFA exige a senha de novo — reduzir a proteção não pode depender só de um access token válido…
- `src/modules/configuracoes/components/mfa-section.jsx` — `MfaSection` · Confirmação do backend sobe para o contexto além do estado local: a página remonta a cada navegação e é…
- `src/modules/configuracoes/hooks/use-auth-settings.js` — `useAuthSettings` · 'GET /auth/settings' — diferente de '/auth/me' (que só ecoa o payload do JWT), essa rota consulta o banc…
- `src/modules/configuracoes/pages/configuracoes-page.jsx` — `ConfiguracoesPage`

## Dashboard (`src/modules/dashboard/`)

- `src/modules/dashboard/pages/dashboard-page.jsx` — `DashboardPage`

## Notificações (`src/modules/notificacoes/`)

- `src/modules/notificacoes/api/notificacoes.api.js` — `listarNotificacoes, marcarComoLida, marcarTodasComoLidas` · A de outro usuário (ou inexistente) é 404.
- `src/modules/notificacoes/components/sino-notificacoes.jsx` — `SinoNotificacoes` · Sino do shell (core, sem flag): contador de não lidas, lista paginada e "Marcar todas como lidas". Clica…
- `src/modules/notificacoes/hooks/use-notificacoes.js` — `useNotificacoes, useMarcarComoLida, useMarcarTodasComoLidas` · Uma página do sino. Não há push: recarrega de tempos em tempos (o contador 'naoLidas' vem junto) e ao ab…
- `src/modules/notificacoes/lib/notificacoes-textos.js` — `MODULO_CORE, TIPO_EVENTO_FALHO, TEXTOS_NOTIFICACAO` · Constantes e textos acessíveis das notificações do core ('core/evento_falho').
- `src/modules/notificacoes/lib/notificacoes.js` — `TAMANHO_NOTIFICACOES, INTERVALO_NOTIFICACOES_MS, aparenciaDaNotificacao, destinoDaNotificacao, textoDoContador, rotuloDoSino +1` · "3", "9+" ou vazio (sem não lidas, o contador some).
- `src/modules/notificacoes/query-keys.js` — `notificacoesKeys` · Query keys das notificações. Invalidar 'all()' recarrega contador e páginas.

## Shell e navegação (`src/modules/shell/`)

- `src/modules/shell/components/account-menu.jsx` — `AccountMenu` · Menu centralizado da conta do usuário (preferências, tema, atalhos e logout).
- `src/modules/shell/components/app-shell.jsx` — `AppShell`
- `src/modules/shell/components/command-palette.jsx` — `CommandPalette, ShortcutsHelpDialog` · Modal de referência com todos os atalhos disponíveis para o perfil do usuário.
- `src/modules/shell/components/module-rail.jsx` — `ModuleRail`
- `src/modules/shell/components/page-sidebar.jsx` — `PageSidebar`
- `src/modules/shell/lib/user-initials.js` — `getInitials` · Gera iniciais do usuário para o avatar da navegação.

Voltar ao [Índice de Arquivos](INDEX.md) ou ao [Índice Geral](../../INDEX.md).
