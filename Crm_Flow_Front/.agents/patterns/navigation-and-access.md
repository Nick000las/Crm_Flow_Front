# Pattern: Navegação, Acesso e Atalhos Globais

## Objetivo

Garantir uma única fonte de verdade para rotas, visibilidade por perfil/feature flag e navegação
completa por teclado e telas móveis.

## Quando usar

Ao adicionar rotas, páginas em módulos, menus, controles condicionais por papel/flag ou atalhos de
teclado.

## Invariantes

- **Fonte única de navegação:** declare módulos e páginas em `src/lib/modules-registry.js`. O
  `AppShell` calcula `modulosVisiveis(user)` uma vez e entrega a mesma lista à `AppSidebar`
  (barra única com todos os módulos e páginas; recolhível no desktop e em `Sheet` no mobile) e à
  `CommandPalette`.
- **Visibilidade centralizada:** use `modulosVisiveis`, `paginaVisivel`, `podeVer` e `temFeature`
  (`src/lib/acesso.js`). Use `ativoEm` para rotas filhas (ex.: `/crm/leads/:id` mantém “Leads”
  ativa sem acender `/crm` em `/crm/configuracoes`).
- **Portões de rota e erro 403:** use `RequireRole` (`src/routes/require-role.jsx`) nas rotas de
  gestão e trate `MODULE_NOT_ENABLED` / `FEATURE_NOT_ENABLED` com `isAccessError` +
  `AcessoIndisponivel`. Lembre: visibilidade no front é apenas UX; o backend autoriza de fato.
- **Ficha por cima de outra tela:** a ficha de um registro (ex.: `LeadSheet`) abre como rota filha
  da tela de origem, que renderiza `<Outlet context={{ baseDoLead }} />`. A tela de origem segue
  montada e mantém a busca na URL (ex.: `?conversa=`); fechar a ficha volta para `baseDoLead` com a
  mesma query. Ex.: a caixa do Atendimento abre `/atendimento/inbox/leads/:id`.
- **Sem abas duplicando a sidebar:** páginas registradas em `modules-registry.js` são acessadas pelo
  shell; não replique os mesmos destinos em abas dentro da página.
- **Atalhos globais (`useGlobalShortcuts`):**
  - `⌘K`/`Ctrl+K`: paleta de comandos (`CommandPalette`).
  - `G` + `D`/`C`/`K`/`S`: Dashboard, CRM, Kanban, Configurações (filtrados por `modulosVisiveis`).
  - `Alt+↑`/`Alt+↓`: alterna páginas do módulo atual.
  - `/`: foca busca principal da tela; `?`: abre `ShortcutsHelpDialog`.
  - Sempre ignore atalhos simples dentro de campos editáveis (`isEditableTarget`), composição IME
    (`isComposingKeyEvent`), eventos já tratados (`defaultPrevented`) ou sobreposições abertas
    (`hasOpenOverlay`, incluindo modais, menus e `.driver-popover`).
  - Atalhos de uma tela só (inbox: `use-atalhos-do-inbox.js`) ligam o próprio listener em `window`
    enquanto a tela existe. Usam `temModificadorPrincipal` (⌘ no Mac, Ctrl no resto; Ctrl no Mac
    fica livre por ser edição de texto) e `podeDispararAtalhoSimples` para teclas de letra. A lista
    mostrada ao usuário sai da constante do módulo (`ATALHOS_DO_INBOX`).
- **Acessibilidade e mobile:** preserve `SkipLink` para `main#conteudo-principal`, `aria-label` em
  botões só com ícone e menu mobile consolidado abaixo de `md` mantendo notificações no cabeçalho.

## Referência real no código

- `src/lib/modules-registry.js` e `src/lib/acesso.js`
- `src/modules/shell/components/app-shell.jsx`, `app-sidebar.jsx`, `command-palette.jsx`
- `src/hooks/use-global-shortcuts.js` e `src/lib/keyboard-shortcuts.js`

## Anti-padrões

- Checar `user.role === 'DONO'` espalhado no JSX do menu em vez de usar `podeVer` / registry.
- Registrar listener `window.addEventListener('keydown')` sem checar `isEditableTarget`,
  `isComposingKeyEvent` e `hasOpenOverlay`.
- Deixar `moduleKey` novo no registry sem conferir o contrato correspondente no backend.
