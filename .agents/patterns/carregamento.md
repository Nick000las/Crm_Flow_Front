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

Telas sob demanda:

- Tela nova entra em `src/lib/telas.jsx` (endereço, esqueleto e `import()`) e a rota usa `<Tela de={TELAS.chave} />`, nunca `React.lazy`.
- Não crie pré-carregamento próprio: usar `Link` já busca o código antes do clique.
- Tela cuja primeira leitura libera as outras declara `consulta` em `telas.jsx`.

## Exemplar

- Esqueletos: `src/components/loading-skeletons.jsx` e `src/components/loading-skeletons-telas.jsx`
- Seções de configuração: `src/modules/atendimento/components/configuracoes/esqueletos-das-secoes.jsx`
- Rolagem infinita: `src/modules/atendimento/inbox/components/conversa-aberta.jsx`

## Armadilhas

- Hook e `consulta` usam a mesma definição exportada (ex.: `consultaDosFunis`); qualquer diferença vira requisição dobrada.
- `React.lazy` segura a troca por até 300 ms mesmo com o código já baixado.
- `fetchNextPage()` cancela a releitura em curso: use `cancelRefetch: false` e espere `!isFetching`.
- `StatusToast` dentro de bloco escondido não aparece: suba o estado.
- `Skeleton` é `relative`: para cobrir um lugar, posicione uma caixa em volta dele.

## Validar

- Compare carregando e carregada em 1440 e 390 px: nada muda de lugar.
- `pnpm medir:navegacao`: resposta ao clique em até 100 ms.
