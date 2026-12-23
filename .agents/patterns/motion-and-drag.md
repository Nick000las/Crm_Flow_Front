# Pattern: Animações (`motion`) e Limites de Arraste

## Objetivo

Manter transições rápidas, contidas e respeitosas a `prefers-reduced-motion`, além de arrastes
precisos que nunca escapam do contêiner funcional ou causam conflitos de layout.

## Quando usar

Ao animar trocas de tela, cards, modais/painéis ou implementar listas ordenáveis e arraste em
quadros Kanban/CRM.

## Invariantes de Motion

- **Tokens centrais:** `<MotionConfig reducedMotion="user">` na raiz + tokens de
  `src/styles/motion.css` e `src/components/motion/motion-tokens.js`:
  - Feedback rápido: `120 ms` · Conteúdo: `180 ms` · Saída de menus: `100 ms`.
  - Modais e painéis: `MODAL_ENTER` (`180 ms`) e `MODAL_EXIT` (`120 ms`, curta porque a janela segura
    o clique até sair; `ease-in-out`, fade +
    deslocamento máximo de `12 px`, sem zoom, sem blur animado, sem sombra animada).
- **Transição global de botões:** a regra de `motion.css` fica em `@layer components`, para as
  classes `transition-*` do componente vencerem. Não a tire da camada.
- **Duração em classes:** use `duration-(--motion-duration-fast)` (hover, foco, cores) ou
  `duration-(--motion-duration-standard)` (barras de progresso, largura, opacidade de conteúdo),
  nunca `duration-150`/`duration-200` fixos. `transition`/`transition-colors` sem duração já usam o
  token rápido (`--default-transition-duration` no `@theme` de `src/index.css`). Liste as
  propriedades (`transition-[width]`, `transition-[opacity,translate]`), nunca `transition-all`.
- **Hover de cards de quadro:** borda `--border-strong` + `--elevation-sm`, igual em Kanban, quadro
  comercial e `InteractiveCard`. O do `.kb-card` mora em `motion.css`; não repita com utilitários
  no JSX nem aumente a especificidade de `.kb-card` no tema claro (use `:where`).
- **Giro de carregamento:** `motion-safe:animate-spin` (como o `Spinner`).
- **Primitivos compartilhados:**
  - `PageTransition` / `ContentTransition`: a tela nova esmaece e sobe 8 px em 220 ms, sem remontar. A
    entrada começa no clique, com o esqueleto, e o conteúdo chega dentro dela (`trocaDeTela`, em
    `lib/telas.jsx`). Se demorar mais, `useRevelarTela` esmaece a troca. Ficha por cima, seção de
    Configurações e aba por link não animam a tela: registre-as em `lib/chave-da-tela.js`.
  - `StaggerList` / `StaggerItem` entram como conjunto (sem cascata atrasando item por item).
  - `InteractiveCard` realça borda/sombra no hover sem deslocar ou encolher o alvo do clique.
  - No `AuthShell`, título e formulário mudam juntos, sem `key` artificial para forçar animação.
- **Movimento reduzido:** respeite com `useReducedMotion` no JS e media query global no CSS,
  desligando animações contínuas ou decorativas. Animações nunca atrasam cliques, foco ou envio.

## Peças de animação (`src/components/motion/`)

Antes de criar uma animação, use uma peça pronta. Todas já tratam "reduzir movimento".

- **Classes (`src/styles/animacoes.css`):** `flow-entra` (conteúdo entra: 180 ms, sobe 6 px),
  `flow-aparece` (só opacidade, 120 ms: erros, quadros, colunas, abas, ícone que troca),
  `flow-cresce` (barra de uso enche uma vez) e `flow-destaque` (realce de 900 ms, uma vez).
- **Entrar e sair:** `Presenca` (um bloco) e `PresencaDeItens` + `ItemPresente` (lista curta), em
  `presenca.jsx`; `ModalPresence` (saída de `ConfirmationDialog` e outros `NativeDialog`).
- **Layout:** `Recolhivel` (painel pequeno), `ListaAnimada` (desliza quem mudou de lugar e dá entrada
  a quem chegou) e `TrocaDeConteudo` (passo, seção ou período, sem remontar os filhos).
- **Hooks e tema:** `useDestaque` (qual item leva `flow-destaque`), `useMontadoAteSair` (janela do
  Base UI montada só quando aberta), `aplicarTema` (`troca-de-tema.js`) e `esmaecerCopia` (saída do que
  código de fora do React remove na hora, como o tutorial).
- **Consulta com `keepPreviousData`:** a `chave` de `TrocaDeConteudo` vem de `useChaveExibida`
  (`modules/atendimento/hooks/use-chave-exibida.js`), que só muda quando os dados novos chegam.

### Cuidados

- `Presenca` e `ModalPresence` ficam sempre montados: `return null` ou `{x && …}` por fora corta a
  saída. Durante a saída o bloco fica `inert` (sem clique, foco nem leitor de tela).
- `PresencaDeItens` exige `relative` no pai e `key` estável, nunca o índice. Pai que fica montado vazio
  não pode ter margem, senão a tela pula de novo quando o último item termina de sair.
- `Recolhivel`: espaçamento vai dentro do painel (o `gap` do pai aparece de uma vez) e o que passa da
  borda é recortado; confira listas suspensas sem portal. Margem negativa não anula o `gap` de um
  `grid`: agrupe o botão e o painel num `div` sem `gap`.
- Item arrastável: só opacidade (`flow-aparece` ou `subir={false}`), nunca `flow-entra`.
- `ListaAnimada` não serve para listas do `@dnd-kit`, que já movem os itens.
- `ListaAnimada entrar={false}` com `PresencaDeItens` dentro: a lista só desliza, e cada item cuida da
  própria entrada e saída. Troca grande (mais de 10) não esmaece nem desliza a lista.
- **Colunas do Kanban (`kanban-card.jsx`):** `CardsDoQuadro` informa as chaves de todos os cards do
  quadro e `LugarDoCard` (no lugar de `ItemPresente`) só esmaece quem saiu dele (arquivado, excluído).
  Quem mudou de coluna ou foi filtrado some na hora, sem cópia na origem. `chave`, `key`, `ordem` e
  `data-item-animado` usam o mesmo valor, que não muda quando o id provisório vira definitivo.
- **Abas (`ui/tabs.jsx`):** na variante `line`, o traço é um `Tabs.Indicator` só, que desliza com
  `translate` e `scale`. Não desenhe traço no `TabsTrigger`; a cor muda em `TracoDaAbaAtiva`.
- Não some duas entradas no mesmo conteúdo; telas com `AsyncContent` já têm a sua (dentro de
  `TabsContent` com dados prontos, ele deixa a entrada para a aba).
- `LinhaDoCadastro` (agenda) é um `ItemPresente`: a lista que a usa precisa de `PresencaDeItens`.
- **Menus, selects e dicas:** saem 4 px do lado do gatilho e só esmaecem ao fechar (`motion.css`).
- **Menu lateral:** ícones não andam ao recolher (`ICON_ONLY` sem centralizar), rótulos usam `Presenca`
  e o item ativo usa `TracoAtivo`. A paleta filtra sem animar e fica presa pelo topo.
- **Propriedades:** anime só `transform` e `opacity`. Exceções: altura no `Recolhivel` e cor (fundo e
  borda) na troca de tema.

## Invariantes de Arraste

- **Contenção obrigatória (`src/lib/drag-bounds.js`):** todo arraste (prévia e ponto de soltura)
  respeita o contêiner funcional intersectado com viewport e ancestrais roláveis:
  - Listas reordenáveis (`ol`/`tbody`): restritas ao eixo vertical dentro da lista.
  - Editor de formulários: permite cruzar seções, contido no editor inteiro.
  - Quadros (CRM e Kanban): permite cruzar colunas, contido em `[data-drag-boundary]`.
- **`@dnd-kit`:** use o modifier compartilhado (`dragBoundsModifier`), `useLinhaOrdenavel` e
  `canScrollDragArea` no `autoScroll`. Cartão arrastável pode entrar só com opacidade, sem deslocar, e
  nunca durante o arraste.
- **Kanban HTML5 nativo:** use `useBoundedNativeDrag` para prévia contida (sem IDs duplicados,
  limpa ao soltar/cancelar/desmontar). Mantenha restauração otimista e bloqueio com filtros ativos.
- **Acessibilidade:** todo arraste tem alternativa por teclado ou botões explícitos (“Mover para…”,
  ↑/↓).

## Referência real no código

- `src/components/motion/motion-tokens.js`, `src/styles/motion.css`
- `src/lib/drag-bounds.js` e `src/hooks/use-bounded-native-drag.js`
- `src/modules/crm/pages/quadro-page.jsx` e `src/modules/crm/components/ordenavel/`

## Anti-padrões

- Usar `transition-all`, molas elásticas, zoom em controles (inclusive `hover:scale-*` e
  `scale-110` em seleção) ou cascatas em listas de trabalho.
- Animar genericamente `[role="status"]`: erros entram só com opacidade (120 ms) e saem na hora;
  contadores esmaecem só ao surgir ou sumir, e o número troca direto.
- Limitar apenas o drop deixando a prévia arrastada vazar pela tela inteira.
