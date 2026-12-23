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
- **Item ativo do menu:** use `useDestino` (`src/hooks/use-destino.js`), não `useLocation`: ele muda no
  clique, antes de a tela montar.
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
- **Duas visões da mesma página e rotas antigas (S2-012):** Negócios (`/crm/negocios`) alterna
  Quadro | Lista pela URL (`?visao=`, funil em `?pipeline=`, busca e filtros preservados);
  `AlternanciaVisao` são `Link`s, então o voltar do navegador funciona. Rota que mudou de lugar não
  some: vira `RedirecionarParaNegocios` (`<Navigate replace>` com `search` e `state`), porque
  notificações e destinos recentes já gravados guardam o caminho antigo. Ao mover a página, tire o
  prefixo antigo de `ativoEm` só depois de o redirecionamento existir.
- **Configuração só para quem altera:** seção de configurações do CRM só aparece para o papel que
  pode gravá-la (`secoes-configuracoes.js`; o OPERADOR vê o Layout e, só para consulta, Funis e
  Catálogo). Fora dessas exceções, tela só de leitura não entra no menu, mesmo que a API permita ler.
  Na consulta não há controles de edição nem texto que mande editar.
- **Um destino por ação no shell:** o tutorial abre por "Ajuda e tutorial" (menu lateral; no celular,
  também o botão do cabeçalho) e a aparência fica em Minha conta e na paleta, não no menu da conta.
- **Sem abas duplicando a sidebar:** páginas registradas em `modules-registry.js` são acessadas pelo
  shell; não replique os mesmos destinos em abas dentro da página.
- **Páginas que dividem um item do menu:** declare `secoes` com `path`, papel e flag próprios na página do
  registry (ex.: `ABAS_DE_RESULTADOS`); `modulosVisiveis` abre na primeira visível e a rota usa
  `AbasDaPagina` como pai. Cada aba mantém a própria rota. As abas ficam abaixo do título: cada
  página desenha `<AbasDoTitulo />` logo depois do `PageHeader`.
- **Configurações em grupos:** `secoes-configuracoes.js` do Atendimento declara 6 grupos com abas; seção que
  sai do menu entra em `SECOES_ANTIGAS`, e rota que vira aba usa `Redirecionar` (`src/routes`). Página embutida
  numa aba recebe `PageHeaderEmbutido`.
- **Busca:** nomes antigos vão em `termos`; seções com endereço (`caminhoDaSecao`) só aparecem ao digitar.
- **Atalhos globais (`useGlobalShortcuts`):**
  - `⌘K`/`Ctrl+K`: paleta de comandos (`CommandPalette`).
  - `G` + `D`/`C`/`K`/`S`: Início, CRM, Kanban, Configurações (filtrados por `modulosVisiveis`).
  - `Alt+↑`/`Alt+↓`: alterna páginas do módulo atual.
  - `/`: foca busca principal da tela; `?`: abre `ShortcutsHelpDialog`.
  - `[`: recolhe/expande o menu lateral, só no desktop (`ATALHO_MENU` e `isMenuToggleShortcut` em
    `keyboard-shortcuts.js`; listada no `ShortcutsHelpDialog`; os botões Recolher/Expandir mantêm
    `aria-label` e tooltip com a tecla).
  - Abrir e fechar ficam no mesmo ponto (primeiro botão do topo; no celular, o "Fechar menu" fica
    onde estava o de abrir). No desktop a borda direita redimensiona (`largura-menu.js`, 208–400 px,
    lembrada no navegador; duplo clique volta ao padrão; arrastar abaixo de 160 px recolhe).
  - Sempre ignore atalhos simples dentro de campos editáveis (`isEditableTarget`), composição IME
    (`isComposingKeyEvent`), eventos já tratados (`defaultPrevented`) ou sobreposições abertas
    (`hasOpenOverlay`, incluindo modais, menus e `.driver-popover`).
  - Atalhos de uma tela só (inbox: `use-atalhos-do-inbox.js`) ligam o próprio listener em `window`
    enquanto a tela existe. Usam `temModificadorPrincipal` (⌘ no Mac, Ctrl no resto; Ctrl no Mac
    fica livre por ser edição de texto) e `podeDispararAtalhoSimples` para teclas de letra. A lista
    mostrada ao usuário sai da constante do módulo (`ATALHOS_DO_INBOX`).
- **Preferência do menu por usuário:** `usePreferenciasMenu` (`src/modules/shell/hooks`) guarda
  `recolhido` e `gruposAbertos` (pronto para grupos de seções) no servidor (`GET`/`PUT
/auth/preferencias`, `shell/api/preferencias.api.js`) e no `localStorage`. O estado inicial vem do
  cache local (sem piscar); a resposta do servidor passa a valer e regrava o cache. Alternar grava
  local na hora e no servidor com debounce (400 ms, mutação otimista; em erro o cache do servidor
  volta e a escolha segue só no local, sem toast). Regras puras em `shell/lib/preferencias-menu.js`.
- **Grupos de seções no menu (S2-020):** módulo com mais de uma página vira grupo (`ehGrupo`); com
  uma só segue link direto. A página marcada `configuracao: true` no registry vai para o fim do
  grupo como "Configurar <módulo>" (a rota continua no registry e na paleta). Regras puras em
  `shell/lib/grupos-menu.js` (`grupoAtivo`, `secaoAtiva`, `estaAberto`, `alternarGrupo`); telas em
  `nav-grupo.jsx` (`GrupoExpandido`: botão com `aria-expanded`/`aria-controls`, altura animada
  com `Recolhivel`; `GrupoRecolhido`: `DropdownMenu` com `openOnHover`, setas,
  Enter e Esc nativos) e `nav-item.jsx`. Aberto = salvo em `gruposAbertos` OU grupo da tela atual;
  abrir por navegação não grava, só o clique na seta grava (chave do grupo = `entry.key`, ≤ 40
  caracteres). Fechar o grupo da tela vale até ela trocar de grupo. A `AppShell` passa
  `gruposAbertos`/`onChangeGruposAbertos` à barra desktop e à do `Sheet`. Seções novas entram só
  declarando a página no registry; meta: qualquer seção em até 2 cliques.
- **Acessibilidade e mobile:** preserve `SkipLink` para `main#conteudo-principal`, `aria-label` em
  botões só com ícone e menu mobile em gaveta (sem `menu-fixo:`) mantendo notificações no cabeçalho.

## Referência real no código

- `src/lib/modules-registry.js` e `src/lib/acesso.js`
- `src/modules/shell/components/app-shell.jsx`, `app-sidebar.jsx`, `command-palette.jsx`
- `src/hooks/use-global-shortcuts.js` e `src/lib/keyboard-shortcuts.js`

## Anti-padrões

- Checar `user.role === 'DONO'` espalhado no JSX do menu em vez de usar `podeVer` / registry.
- Registrar listener `window.addEventListener('keydown')` sem checar `isEditableTarget`,
  `isComposingKeyEvent` e `hasOpenOverlay`.
- Deixar `moduleKey` novo no registry sem conferir o contrato correspondente no backend.
