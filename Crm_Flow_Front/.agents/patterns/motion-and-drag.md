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
  - `ContentTransition` faz fade discreto sem esconder/mover/remontar.
  - `PageTransition` reage apenas ao `pathname` (filtros, busca e paginação não animam a página).
  - `StaggerList` / `StaggerItem` entram como conjunto (sem cascata atrasando item por item).
  - `InteractiveCard` realça borda/sombra no hover sem deslocar ou encolher o alvo do clique.
  - No `AuthShell`, título e formulário mudam juntos, sem `key` artificial para forçar animação.
- **Movimento reduzido:** respeite com `useReducedMotion` no JS e media query global no CSS,
  desligando animações contínuas ou decorativas. Animações nunca atrasam cliques, foco ou envio.

## Invariantes de Arraste

- **Contenção obrigatória (`src/lib/drag-bounds.js`):** todo arraste (prévia e ponto de soltura)
  respeita o contêiner funcional intersectado com viewport e ancestrais roláveis:
  - Listas reordenáveis (`ol`/`tbody`): restritas ao eixo vertical dentro da lista.
  - Editor de formulários: permite cruzar seções, contido no editor inteiro.
  - Quadros (CRM e Kanban): permite cruzar colunas, contido em `[data-drag-boundary]`.
- **`@dnd-kit`:** use o modifier compartilhado (`dragBoundsModifier`), `useLinhaOrdenavel` e
  `canScrollDragArea` no `autoScroll`. Não some animações de entrada nos cards arrastáveis.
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
- Animar genericamente `[role="status"]` (erros e contadores entram/saem instantaneamente).
- Limitar apenas o drop deixando a prévia arrastada vazar pela tela inteira.
