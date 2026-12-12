# Índice do Projeto — Core, Rotas e Componentes Compartilhados

> Gerado automaticamente por `pnpm index:update` (119 arquivos).
> Entrada da aplicação, rotas, controles em `src/components/ui/`, componentes compartilhados, hooks globais, `lib/`, `services/`, PWA e estilos.

## Entrada (`src/`)

- `src/app.jsx` — Implementa a integração de app, na área de aplicação, mantendo seus recursos e contratos compartilhados.
- `src/formulario-publico-app.jsx` — `FormularioPublicoApp` · Árvore só da página pública do formulário ('/f/:token'): sem 'AuthProvider', então sem restaurar sessão,…
- `src/index.css` — Escala abaixo de 'text-xs' (12 px): rótulos, metadados e selos. Nunca 'text-[Npx]'.
- `src/main.jsx` — Implementa a integração de main, na área de aplicação, mantendo seus recursos e contratos compartilhados.

## Componentes compartilhados (`src/components/`)

- `src/components/acesso-indisponivel.jsx` — `AcessoIndisponivel` · Estado de página para 403 'MODULE_NOT_ENABLED' / 'FEATURE_NOT_ENABLED' (detectar com 'isAccessError'). N…
- `src/components/api-error-alert.jsx` — `ApiErrorAlert`
- `src/components/app-splash-loader.jsx` — `AppSplashLoader` · Tela de abertura institucional exibida durante a restauração inicial da sessão (tenant ou painel master)…
- `src/components/barra-de-uso.jsx` — `BarraDeUso` · Barra semântica de uso de cota (armazenamento e uso mensal de IA) com alertas acessíveis para os patamar…
- `src/components/checklist-do-guia.jsx` — `ChecklistDoGuia` · Lista do guia de configuração (M3): score, itens com estado e peso efetivo, obrigatórios e conclusão. A…
- `src/components/confirmation-dialog.css` — Folha de estilos.
- `src/components/confirmation-dialog.jsx` — `ConfirmationDialog` · Confirmação compartilhada. Renderiza na top layer para funcionar também quando a ação parte de um editor…
- `src/components/documento-legal-dialog.jsx` — `DocumentoLegalDialog` · Lê uma versão de documento legal ('GET path') e mostra o texto em Markdown sanitizado. Serve ao tenant (…
- `src/components/empty-state.jsx` — `EmptyState` · Estado vazio padronizado para listas, quadros, tabelas e módulos sem dados.
- `src/components/envio-bloqueado.jsx` — `BotaoDeEnvio, AnuncioDeBloqueio` · Controles de envio com contagem regressiva e anúncio acessível para bloqueios de limite de tentativas (H…
- `src/components/field-error.jsx` — `FieldError` · Mensagem de erro inline para campos de formulário. Substitui os balões nativos de validação HTML5 do nav…
- `src/components/loading-skeletons.jsx` — `AsyncContent, BoardSkeleton, TableSkeleton, CardGridSkeleton, FormSkeleton, MetricsSkeleton` · Kit de skeletons espelhados no layout real e wrapper 'AsyncContent' com crossfade suave entre carregamen…
- `src/components/loading-state.jsx` — `LoadingState` · Carregamento limitado à área que consulta dados; nunca cobre a aplicação.
- `src/components/markdown-seguro.jsx` — `MarkdownSeguro` · Markdown renderizado sem HTML cru ('react-markdown' não interpreta HTML sem 'rehype-raw'), com GFM para…
- `src/components/matiz-brand.jsx` — `MatizMark, MatizLogo` · Marca oficial Matiz: símbolo vetorial para espaços compactos (Rail/ícones) e lockups horizontal/empilhad…
- `src/components/module-placeholder.jsx` — `ModulePlaceholder`
- `src/components/page-header.jsx` — `PageTrail, PageHeader` · Cabeçalho padrão das telas autenticadas: trilha (ou sobretítulo), título, descrição e ações. 'PageTrail'…
- `src/components/page-transition.jsx` — `PageTransition` · Anima o conteúdo da rota sem remontar seus filhos nem descartar estado local.
- `src/components/screen-error-boundary.jsx` — `ScreenErrorBoundary` · Captura erros inesperados de renderização de uma tela e mostra uma recuperação no lugar dela, mantendo m…
- `src/components/section-intro.jsx` — `SectionIntro` · Apresenta a finalidade e o uso de uma seção com título, descrição visível e ícone opcional.
- `src/components/session-recovery.jsx` — `SessionRecovery`
- `src/components/skip-link.jsx` — `SkipLink`
- `src/components/stat-card.jsx` — `StatCard` · Cartão de métrica Enterprise com valor em fonte Geist e números tabulares.
- `src/components/status-toast.jsx` — `StatusToast` · Renderiza avisos breves flutuantes ('role="status"') sem causar deslocamento de layout.
- `src/components/theme-provider.jsx` — `ThemeProvider`
- `src/components/theme-toggle.jsx` — `ThemeToggle`

## Motion (`src/components/motion/`)

- `src/components/motion/content-transition.jsx` — `ContentTransition` · Mantém conteúdo e foco disponíveis durante a troca, sem remontar os filhos.
- `src/components/motion/fade-in.jsx` — `FadeIn` · Entrada suave para blocos, cabeçalhos e painéis de conteúdo. Mantém o conteúdo legível e desativa a anim…
- `src/components/motion/interactive-card.jsx` — `InteractiveCard` · Feedback de borda e sombra sem mover o alvo do clique.
- `src/components/motion/modal-presence.jsx` — `ModalPresence` · Mantém o diálogo montado até terminar a saída, inclusive em confirmações aninhadas.
- `src/components/motion/motion-tokens.js` — `MOTION_EASE, MOTION_DURATION, TRANSITION_FAST, MODAL_ENTER, MODAL_EXIT, MODAL_HIDDEN +1`
- `src/components/motion/stagger-list.jsx` — `StaggerList, StaggerItem`

## Controles UI (`src/components/ui/`)

- `src/components/ui/alert-dialog.jsx` — `AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter +6`
- `src/components/ui/alert.jsx` — `Alert`
- `src/components/ui/badge.jsx` — `Badge, badgeVariants`
- `src/components/ui/button.jsx` — `Button, buttonVariants`
- `src/components/ui/card.jsx` — `Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader +1`
- `src/components/ui/checkbox.jsx` — `Checkbox`
- `src/components/ui/control-styles.js` — `controlVariants` · Aparência comum a inputs, textareas e selects nativos ou Base UI.
- `src/components/ui/dialog.jsx` — `Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader +4`
- `src/components/ui/dropdown-menu.jsx` — `DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel +9`
- `src/components/ui/form.jsx` — `Form` · Formulário nativo com foco preservado após envio e Ctrl/Cmd+Enter para salvar.
- `src/components/ui/input.jsx` — `Input`
- `src/components/ui/label.jsx` — `Label`
- `src/components/ui/native-dialog.jsx` — `NativeDialog` · Preserva a top layer, o foco e o bloqueio do fundo até o fim da saída.
- `src/components/ui/native-select.jsx` — `NativeSelect` · Preserva options, eventos, refs e valores de formulários do select HTML.
- `src/components/ui/popover.jsx` — `Popover, PopoverContent, PopoverDescription, PopoverHeader, PopoverTitle, PopoverTrigger`
- `src/components/ui/radio.jsx` — `Radio` · Radio nativo com semântica, navegação por setas e envio de formulário preservados.
- `src/components/ui/select.jsx` — `Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectScrollDownButton +4`
- `src/components/ui/separator.jsx` — `Separator`
- `src/components/ui/sheet.jsx` — `Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader +2` · Painel lateral deslizante (Drawer/Sheet) compartilhado com tamanhos configuráveis, fechamento animado vi…
- `src/components/ui/skeleton.jsx` — `Skeleton` · Renderiza skeleton com brilho deslizante suave adaptado aos temas claro e escuro.
- `src/components/ui/spinner.jsx` — `Spinner` · Ícone decorativo; o rótulo acessível pertence ao componente em carregamento.
- `src/components/ui/switch.jsx` — `Switch`
- `src/components/ui/table.jsx` — `Table, TableBody, TableCaption, TableCell, TableFooter, TableHead +2`
- `src/components/ui/tabs.jsx` — `Tabs, TabsContent, TabsList, tabsListVariants, TabsTrigger`
- `src/components/ui/textarea.jsx` — `Textarea`
- `src/components/ui/tooltip.jsx` — `Tooltip, TooltipContent, TooltipProvider, TooltipTrigger`

## Hooks compartilhados (`src/hooks/`)

- `src/hooks/create-auth-session.js` — `createAuthSession, getResponseUser` · Gerencia o ciclo de sessão, restauração, refresh e clientes autenticados separados por área.
- `src/hooks/use-admin-auth.js` — `AdminAuthProvider, useAdminAuth` · Sessão master — instância própria de 'createAuthSession', deliberadamente separada da sessão do tenant:…
- `src/hooks/use-bloqueio-de-tentativas.js` — `useBloqueioDeTentativas` · Hook de bloqueio temporário de envio após HTTP 429 ('RATE_LIMITED') com contagem baseada em timestamp re…
- `src/hooks/use-bounded-native-drag.js` — `useBoundedNativeDrag` · Mantém a prévia HTML5 dentro do quadro sem mudar os contratos nativos de drop.
- `src/hooks/use-debounced-callback.js` — `useDebouncedCallback` · Versão "debounced" de 'callback': só dispara depois de 'delayMs' sem nova chamada. Debounce no evento (e…
- `src/hooks/use-delayed-loading.js` — `useDelayedLoading` · Evita flash de skeleton em carregamentos muito rápidos (cache ou rede local).
- `src/hooks/use-dialog-open-transition.js` — `useDialogOpenTransition` · Rotas podem montar o diálogo já aberto; prepara a primeira entrada do Base UI.
- `src/hooks/use-global-shortcuts.js` — `useGlobalShortcuts` · Registra atalhos globais de navegação do AppShell: - '⌘K' / 'Ctrl+K': abre ou fecha a paleta de comandos…
- `src/hooks/use-login-flow.js` — `LOGIN_STEP, useLoginFlow` · Orquestração do login, compartilhada pelo login do tenant e pelo da área master.
- `src/hooks/use-recarregar-sessao.js` — `useRecarregarSessaoAoAbrir` · Hook que relê '/me' ao abrir telas de configuração ou acesso indisponível para sincronizar flags do back…
- `src/hooks/use-theme.js` — `THEME_STORAGE_KEY, THEME_OPTIONS, ThemeContext, isValidTheme, resolveTheme, readStoredTheme +1`
- `src/hooks/use-tour.js` — `useTour` · Gerencia o ciclo de vida do tutorial interativo (Driver.js) para a rota atual, respeitando elementos vis…
- `src/hooks/use-visivel-uma-vez.js` — `useVisivelUmaVez` · Vira 'true' na primeira vez que o elemento aparece e não volta: serve para adiar uma busca até ela ser n…
- `src/hooks/useAuth.js` — `AuthContext, AuthProvider, useAuth` · Expõe a sessão autenticada do tenant e resolve o usuário com módulos e permissões atuais.

## Utilitários puros (`src/lib/`)

- `src/lib/acesso.js` — `podeVer, temFeature, paginaVisivel, moduloVisivel` · Página de navegação com subseções próprias (CRM › Configurações): só aparece se o usuário enxerga ao men…
- `src/lib/botao-de-envio.js` — `estadoDoBotao, anuncioDoBloqueio, comMensagemDoLimite` · Regras puras do estado visual, anúncio acessível e mensagem padrão do botão de envio sob bloqueio de lim…
- `src/lib/bytes.js` — `formatarBytes` · Formatação pura de tamanhos de arquivo em base decimal (1 GB = 10^9 bytes) para cotas de armazenamento.
- `src/lib/contraste.js` — `corValida, luminancia, razaoDeContraste, marcadorPrecisaContorno` · Marcador de cor que some no fundo (amarelo-claro no branco) ganha contorno.
- `src/lib/dinheiro.js` — `textoDeCentavos, reaisDeCentavos, centavosDeReais` · Formatação e conversão puras de valores monetários em centavos de real (BRL) para cotas e tetos de IA.
- `src/lib/download.js` — `salvarBlob, salvarCsv` · Dispara o download de um Blob no navegador, sem abrir aba nova.
- `src/lib/drag-bounds.js` — `clampDragTransform, visibleDragBounds, dragBoundsModifier, canScrollDragArea` · Impede autoscroll de passar da área útil, preservando listas longas e quadros largos.
- `src/lib/form-validation.js` — `validateRequired, validateEmail, validateMinLength, validateExactDigits, validatePasswordMatch, focusFirstInvalidField` · Move o foco para o primeiro campo com erro dentro de um formulário.
- `src/lib/keyboard-shortcuts.js` — `isComposingKeyEvent, isEditableTarget, hasOpenOverlay, buildNavigationCommands, findChordDestination, filterCommands +1` · Filtra comandos ignorando acentos e maiúsculas/minúsculas.
- `src/lib/legal.js` — `CODIGO_ACEITE_PENDENTE, ROTULOS_DOCUMENTO, rotuloDoDocumento, pendenciasLegais, temAceitePendente, aceitaveis +2` · Documentos legais e aceite (M2): rótulos dos tipos, leitura de 'user.legal' e do 403 'ACEITE_LEGAL_PENDE…
- `src/lib/limite-tentativas-textos.js` — `TEXTOS_LIMITE, textoDoBotaoBloqueado, textoDaEspera` · Textos do limite de tentativas no login (HTTP 429 'RATE_LIMITED'), mantendo resposta neutra sem expor ex…
- `src/lib/limite-tentativas.js` — `LIMITE, ehLimiteDeTentativas, segundosDeEspera, prazoDoBloqueio, segundosRestantes, partesDaEspera +1` · Limite de tentativas do login (B0): cálculo puro de prazo, segundos restantes e formatação da contagem r…
- `src/lib/mes.js` — `ehMes, textoDoMes` · Validação e formatação puras de competências mensais no formato 'AAAA-MM'.
- `src/lib/modules-registry.js` — `UTILITY_ITEMS, PLACEHOLDER_ICON, modulosVisiveis, isPageActive, findActiveModule` · A página casa pelo caminho exato ou por um prefixo de 'ativoEm'. Casar por prefixo do próprio 'path' não…
- `src/lib/objetos.js` — `semChave` · Cópia sem 'chave'. Devolve o mesmo objeto se a chave não existe, para um 'setState' não renderizar à toa.
- `src/lib/onboarding.js` — `CODIGO_OBRIGATORIOS_PENDENTES, ROTA_DO_GUIA, ITENS_DO_GUIA, itemDoGuia, resumoDoGuia, mostrarGuia +3` · Guia de configuração (M3): mapa único chave → rótulo, tela e alvo do tour, e leitura do resumo em 'user.…
- `src/lib/pagina-publica.js` — `ehPaginaPublica, prepararCabecalhoPublico` · Metas da página pública: o token está na URL, então nada de 'Referer' para fora e nada de indexação. Ent…
- `src/lib/preferencia-local.js` — `lerPreferencia, salvarPreferencia` · Preferência de quem está vendo, em 'localStorage'. Pode voltar vazia: nada que precise persistir de verd…
- `src/lib/query-client.js` — `shouldRetry, createQueryClient, queryClient` · Instância compartilhada pelo bootstrap e pela limpeza da sessão tenant.
- `src/lib/recent-destinations.js` — `SHELL_EVENT_OPEN_PALETTE, SHELL_EVENT_START_TOUR, requestOpenCommandPalette, requestStartTour, readRecentDestinations, recordRecentDestination` · Armazena destinos recentes do usuário (quadros e pipelines) e dispara eventos leves do shell para abrir…
- `src/lib/roles.js` — `ROLES, rotuloDoRole` · Espelho de 'ROLES' do back ('Back/src/shared/constants/index.js').
- `src/lib/tours.js` — `TOURS, resolveTourForRoute, isTourElementVisible, resolveVisibleTourSteps, createDriverOptions` · Definições declarativas de tutoriais interativos (Driver.js) por tela e helpers puros para resolução por…
- `src/lib/uso-da-cota.js` — `LIMITE_AVISO, LIMITE_CHEIO, nivelDoUso, larguraDaBarra, textoDoPercentual` · Cálculo puro de níveis (normal, aviso >=80%, cheio >=100%) e texto percentual de cotas de uso.
- `src/lib/utils.js` — `cn`

## PWA (`src/pwa/`)

- `src/pwa/install-app-section.jsx` — `InstallAppSection` · Implementa a integração de install app section, na área de aplicação, mantendo seus recursos e contratos…
- `src/pwa/pwa-status.jsx` — `PwaStatus` · Implementa a integração de pwa status, na área de aplicação, mantendo seus recursos e contratos comparti…
- `src/pwa/pwa-store.js` — `createPwaStore, pwaStore` · Estado de instalação e atualização, sem persistir sessão ou dados do CRM.
- `src/pwa/service-worker.js` — Implementa a integração de service worker, na área de aplicação, mantendo seus recursos e contratos comp…
- `src/pwa/use-pwa.js` — `usePwa`

## Rotas (`src/routes/`)

- `src/routes/(admin)/admin-layout.jsx` — `AdminLayout` · Define as rotas de admin layout, na área de aplicação, conectando telas ou endpoints aos seus pontos de…
- `src/routes/(admin)/admin.routes.jsx` — `useAdminRoutes` · Área master: auth própria, deliberadamente fora do 'useAuth' do tenant — estar logado como tenant não mu…
- `src/routes/(app)/app-layout.jsx` — `AppLayout` · Define as rotas de app layout, na área de aplicação, conectando telas ou endpoints aos seus pontos de en…
- `src/routes/(app)/app.routes.jsx` — `appRoutes` · Rotas autenticadas. O portão de acesso mora na rota-pai (AppLayout).
- `src/routes/(auth)/auth.routes.jsx` — `useAuthRoutes` · Login do tenant — sem shell, layout mínimo.
- `src/routes/app-routes.jsx` — `AppRoutes` · Define as rotas de app routes, na área de aplicação, conectando telas ou endpoints aos seus pontos de en…
- `src/routes/require-role.jsx` — `RequireRole` · Portão de papel (e, opcionalmente, de feature flag) para rotas. É só UX — esconde a tela de quem não pod…

## Serviços HTTP e sessão (`src/services/`)

- `src/services/api-error.js` — `CLIENT_ERROR_CODES, ACCESS_ERROR_CODES, ApiError, createApiErrorFromResponse, createNetworkError, isAccessError +3` · 403 de contratação/rollout: a tela mostra um estado próprio ('AcessoIndisponivel') em vez de um alerta d…
- `src/services/api.js` — `API_BASE_URL, apiRequest, api, getBackendHealth, ACCESS_ERROR_CODES, ApiError +5` · Cliente HTTP compartilhado: envelopes de resposta, erros e transporte das requisições.
- `src/services/content-disposition.js` — `parseFilename` · Extrai o nome do arquivo de um cabeçalho 'Content-Disposition'. 'filename*' (RFC 5987) tem prioridade po…
- `src/services/session.js` — `restoreSession` · /auth/session recebe também cookies antigos com Path=/auth.

## Estilos (`src/styles/`)

- `src/styles/driver-theme.css` — Tema do Driver.js alinhado aos tokens semânticos do Flow CRM (Claro e Escuro).
- `src/styles/light-theme.css` — Identidade do modo claro. O modo escuro continua usando seus próprios tokens.
- `src/styles/motion.css` — Base UI mantém o foco e controla a montagem durante as transições.

Voltar ao [Índice de Arquivos](INDEX.md) ou ao [Índice Geral](../../INDEX.md).
