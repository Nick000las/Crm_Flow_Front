# Carregamento e avisos

## Regras

- Carregue por região: troque só a área que espera; numa releitura, mantenha os dados atuais na tela.
- No primeiro carregamento, use `AsyncContent` com um esqueleto que tem a forma da tela pronta, também no celular.
- O que chega depois não empurra: reserve o lugar, ponha no fim ou deixe desativado.
- Use um indicador por região; junto de esqueleto, `<LoadingState somenteLeitor />`.
- Nunca mostre "nenhum item" antes de a consulta terminar.
- Botão que grava usa `loading` e `loadingText`, com o estado daquela operação e não um `busy` da página.
- Sucesso passageiro usa `StatusToast`, não faixa que empurra o conteúdo.
- Trate falha de acesso (`isAccessError`) com `AcessoIndisponivel`; as outras, com `ApiErrorAlert`.
- Dispare leituras independentes juntas (`Promise.all`; `allSettled` se resultado parcial serve).
- Descarte resposta antiga e não grave duas vezes ao mesmo tempo no mesmo recurso.

Tabelas (as colunas não podem mudar de lugar entre esqueleto, pronta, vazia e outra página):

- Declare as colunas uma vez, num `modelo` em `lib/modelos-de-tabela.js` do módulo: `id`, `rotulo`, `largura` em rem, altura da linha e o modo cartão. O tipo está em `src/lib/colunas-da-tabela.js`.
- Use o mesmo `modelo` em `<Table>`, `<TableColumnsHeader>`, `<TableSkeleton>`, `<TabelaVazia>` e `<MetricsSkeleton>`; nunca `min-w`/`max-w` na célula.
- Texto que pode passar da coluna usa `<TextoCortado className="block truncate">`: corta com "…" e mostra inteiro na dica.
- Coluna que depende de permissão ou flag sai de quem a pessoa é, não da resposta; a célula espera com `Skeleton`.
- Coluna que depende dos campos da empresa lembra as da última visita (`use-modelo-dos-leads.js`, `use-modelo-dos-negocios.js`): só larguras e ids, nunca dado de pessoa.
- O texto e os botões acima da tabela já aparecem no carregamento (botão desativado).
- Lista de itens que não é tabela usa `LinhasSkeleton`, com as classes de linha da lista.

Telas sob demanda:

- Tela nova entra em `src/lib/telas.jsx` (endereço, esqueleto e `import()`) e a rota usa `<Tela de={TELAS.chave} />`, nunca `React.lazy`.
- Não crie pré-carregamento próprio: usar `Link` já busca o código antes do clique.
- Tela cuja primeira leitura libera as outras declara `consulta` em `telas.jsx`.

## Exemplar

- Esqueletos: `src/components/loading-skeletons.jsx` e `src/components/loading-skeletons-telas.jsx`
- Tabela com modelo: `src/modules/atendimento/pages/templates-page.jsx` e `src/modules/crm/components/leads-conteudo.jsx`
- Seções de configuração: `src/modules/atendimento/components/configuracoes/esqueletos-das-secoes.jsx`
- Rolagem infinita: `src/modules/atendimento/inbox/components/conversa-aberta.jsx`

## Armadilhas

- Hook e `consulta` usam a mesma definição exportada (ex.: `consultaDosFunis`); qualquer diferença vira requisição dobrada.
- `React.lazy` segura a troca por até 300 ms mesmo com o código já baixado.
- `fetchNextPage()` cancela a releitura em curso: use `cancelRefetch: false` e espere `!isFetching`.
- `StatusToast` dentro de bloco escondido não aparece: suba o estado.
- A soma das larguras é o mínimo da tabela: acima do espaço, ela rola de lado. Confira em 1024 e 1280 px.
- A coluna de ações precisa caber o botão com o respiro da célula (um botão: 4,25rem).
- Quem rola no app é o `<main>`, com `scrollbar-gutter: stable`; sem isso a barra de rolagem estreita a tabela quando os dados chegam.
- `Skeleton` é `relative`: para cobrir um lugar, posicione uma caixa em volta dele.

## Validar

- Compare carregando e carregada em 1440 e 390 px: nada muda de lugar.
- Tabela nova entra em `TELAS_COM_TABELA` (`e2e/helpers/tabelas.js`); `e2e/alinhamento-das-tabelas.spec.js` trava colunas, altura da linha e topo.
- `pnpm medir:navegacao`: resposta ao clique em até 100 ms.
