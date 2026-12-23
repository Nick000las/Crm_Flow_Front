# Pattern: Carregamento, Feedback Assíncrono e Paralelismo

## Objetivo

Evitar saltos de layout, telas piscando em respostas rápidas e travamentos globais, deixando claro
em cada região o que está carregando, vazio ou com erro.

## Quando usar

Em toda consulta inicial, revalidação, mutação de formulário/botão, feedback de sucesso ou múltiplas
requisições independentes.

## Invariantes

- **Carregamento por região (nunca global):** substitua apenas a área que aguarda dados. Em
  revalidações, mantenha os dados atuais visíveis com indicador local/inline (sem desmontar
  formulários nem apagar rascunhos).
- **Skeletons sem vão:** para carregamentos iniciais de páginas/listas/quadros, use
  `AsyncContent` + skeletons de `src/components/loading-skeletons.jsx` (`BoardSkeleton`,
  `TableSkeleton`, `CardGridSkeleton`, `FormSkeleton`, `MetricsSkeleton`). O skeleton aparece junto
  com o clique (sem área vazia antes); `delayMs` do `AsyncContent` só para recargas pequenas dentro
  de uma tela já aberta.
- **O esqueleto tem a forma da tela:** o de `telas.jsx` começa pelo `CabecalhoSkeleton` (mesmas
  alturas do `PageHeader`) e segue com abas, barra e corpo de
  `src/components/loading-skeletons-telas.jsx`; o que a tela mostra enquanto os dados chegam usa o
  mesmo corpo. No celular, onde a tabela vira cartões, o esqueleto também (`TableSkeleton` já faz).
  Compare carregando × carregada a 1440 e 390 px: nada deve mudar de lugar.
- **Seções de configuração:** o esqueleto repete os cartões que chegam (mesma ordem, alturas
  próximas nos dois tamanhos); ver `configuracoes/esqueletos-das-secoes.jsx` do atendimento. O
  `Skeleton` é `relative` (brilho): para cobrir um lugar, posicione uma caixa em volta dele.
- **O que chega depois não empurra:** aviso, botão ou cartão que depende de outra consulta tem o lugar
  reservado (botão desativado, esqueleto), vai para o fim da página ou fica invisível até a seção
  terminar. Não segure a tela inteira por causa dele.
- **Um indicador por região:** junto de um esqueleto, `<LoadingState somenteLeitor />` (só o anúncio);
  spinner visível em cima de esqueleto empurra o conteúdo quando some.
- **Telas sob demanda:** toda tela nova entra em `src/lib/telas.jsx` (endereço, esqueleto e `import()`) e
  a rota usa `<Tela de={TELAS.chave} />`, sem `React.lazy`: o `Suspense` segura a troca por até 300 ms
  mesmo com o código já baixado. O menu e o esqueleto respondem pelo `useDestino` (muda no clique); a
  tela usa o `useLocation` (muda quando ela monta). Confira com `pnpm medir:navegacao` (≤ 100 ms).
- **Pré-carregamento:** o código da tela vem antes do clique: link sob mouse, foco ou dedo
  (`useIntencaoDeAbrir`, `src/hooks/use-precarga.js`) e, no ocioso, as mais usadas e as de `depois`
  em `telas.jsx`. Basta usar `<a>`/`Link`; não crie precarga própria. Telas leves e muito usadas vão
  no arquivo de abertura (`jaNoApp`).
- **Primeira leitura adiantada:** tela que só dispara as outras consultas depois de uma primeira
  (Negócios: funis → colunas → cards) declara `consulta` em `telas.jsx`; a precarga faz o
  `prefetchQuery` na intenção e no ocioso (`useAdiantarDados`), só para quem tem a página no menu e
  sem avisar erro. Hook e busca adiantada usam a mesma definição exportada (ex.: `consultaDosFunis`);
  `queryKey`, `queryFn` ou `staleTime` diferentes viram requisição dobrada.
- **Abertura inicial da sessão:** use `AppSplashLoader` (`src/components/app-splash-loader.jsx`) nos
  portões de restauração de sessão (`app-routes.jsx` e `admin.routes.jsx`).
- **Spinner e estado inline:** use `Spinner` (`src/components/ui/spinner.jsx`) e `LoadingState`
  (`src/components/loading-state.jsx`, com `role="status"` e `aria-busy`). Nunca exiba “nenhum item”
  antes de a requisição concluir.
- **Botões em mutação:** use `Button` com `loading` e `loadingText`, amarrado ao estado específico
  daquela operação (`saving`, `commentSubmitting`, `membersLoading`). Botões de cancelar não mostram
  spinner por estarem desabilitados.
- **Feedback flutuante sem layout shift:** confirmações transitórias de sucesso usam `StatusToast`
  (`src/components/status-toast.jsx`) em vez de banners inline que empurram o layout. Não o monte dentro de
  bloco que pode ser escondido (`hidden`, recolhido): o `position: fixed` não escapa do
  `display: none`; suba o estado do aviso para fora. Abaixo de `lg` o aviso aparece no topo, para
  não cobrir a barra de salvar nem os botões do rodapé.
- **Requisições independentes em paralelo:** dispare chamadas independentes juntas via
  `await Promise.all([a(), b()])` (sem `await` dentro do array). Use `Promise.allSettled` ou
  tratamento por chamada quando resultados parciais forem aceitos. Mantenha sequencial apenas o que
  tem dependência real (ex.: criar antes de usar ID; salvar antes de recarregar).
- **Concorrência segura:** descarte respostas antigas de requisições sobrepostas (ou use React
  Query), não dispare mutações concorrentes no mesmo recurso nem arrays sem limite de chamadas.
- **Rolagem infinita não cancela a releitura:** `fetchNextPage()` cancela por padrão o refetch em
  curso, e o item recém-criado some da tela até a próxima invalidação. No disparo automático use
  `ativo: hasNextPage && !isFetching` e `fetchNextPage({ cancelRefetch: false })` (ver
  `inbox/components/conversa-aberta.jsx`).

## Referência real no código

- `src/components/app-splash-loader.jsx`
- `src/components/loading-skeletons.jsx` e `src/hooks/use-delayed-loading.js`
- `src/components/loading-state.jsx` e `src/components/ui/spinner.jsx`
- `src/components/status-toast.jsx`
- `src/modules/kanban/pages/kanban-page.jsx` (recarga paralela de card/quadro)

## Anti-padrões

- Usar um único booleano `busy` para colocar “Salvando…” em todos os botões da página.
- Exibir apenas texto cru “Carregando…” ou criar spinners customizados por tela.
- Agrupar consultas independentes num bloqueio global único só para usar `Promise.all`.
