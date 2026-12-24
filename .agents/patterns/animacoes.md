# Animações

## Regras

- Nada surge nem some do nada: entrada, saída e troca de conteúdo usam uma peça pronta de `src/components/motion/`.
- Respeite "reduzir movimento": as peças prontas já tratam; em código próprio, use `useReducedMotion` ou a media query.
- A animação nunca atrasa clique, foco ou envio.
- Anime só `transform` e `opacity`; exceções: altura no `Recolhivel` e no `<details>`, enchimento de barra e cor (hover e tema).
- Use as durações de `src/styles/motion.css` (`duration-(--motion-duration-fast)`), nunca número fixo.
- Liste as propriedades da transição, nunca `transition-all`.
- Sem mola, zoom, `hover:scale-*` nem cascata em lista de trabalho.
- Não some duas entradas no mesmo conteúdo; `AsyncContent` já tem a dele.
- Giro usa `motion-safe:animate-spin`.

| Preciso de                            | Peça                                           |
| ------------------------------------- | ---------------------------------------------- |
| Conteúdo entra / só opacidade         | classes `flow-entra` / `flow-aparece`          |
| Um bloco entra e sai                  | `Presenca`                                     |
| Itens de lista curta entram e saem    | `PresencaDeItens` com `ItemPresente`           |
| Lista de cadastro: item abre e fecha  | `ListaQueAbre` com `ItemRecolhivel`            |
| Estado vazio e lista trocam de lugar  | `VazioOuLista`                                 |
| Linhas de formulário sem id           | `useChavesDaLista` (chave estável por linha)   |
| Lista desliza ao mudar de ordem       | `ListaAnimada`                                 |
| Item ativo de um menu de links        | `RealceAtivo` (o fundo desliza)                |
| Abrir e fechar painel                 | `Recolhivel`                                   |
| Erro, aviso ou campo que surge no CRM | `components/motion/surge.jsx` (pai `flex`)     |
| Linha de tabela entra e sai           | `components/motion/corpo-da-tabela.jsx`        |
| Lista do CRM que reordena e abre      | `crm/components/ordenavel/itens-da-ordem`      |
| Tela do quadro que muda de altura     | `components/motion/altura-na-troca`            |
| `<details>` nativo                    | nada: `animacoes.css` já anima                 |
| Trocar passo, seção ou período        | `TrocaDeConteudo`                              |
| Realçar um item uma vez               | `useDestaque` com `flow-destaque`              |
| Saída do que sai do DOM fora do React | `esmaecerCopia`                                |
| Trocar de tela                        | nada: `PageTransition` e `telas.jsx` já cuidam |

## Exemplar

- Peças: `src/components/motion/presenca.jsx` e `src/components/motion/recolhivel.jsx`
- Classes: `src/styles/animacoes.css`

## Armadilhas

- `Presenca` e `ModalPresence` ficam sempre montados: `{x && …}` por fora corta a saída.
- `PresencaDeItens` exige `relative` no pai e `key` estável, nunca o índice; pai vazio não pode ter margem.
- `Recolhivel`: o espaço vai dentro do painel, porque o `gap` do pai aparece de uma vez; o que passa da borda é cortado. Para anular esse `gap`, use pai `flex flex-col gap-4` com `-mt-4` no painel e `pt-4` dentro; em `grid` a margem negativa não funciona.
- Item arrastável usa só opacidade, e `ListaAnimada` não serve para lista do `@dnd-kit`.
- Com `keepPreviousData`, a `chave` de `TrocaDeConteudo` vem de `useChaveExibida`.
- Ficha por cima, seção ou aba por link não animam a tela: registre em `src/lib/chave-da-tela.js`.
- Duas telas no mesmo caminho, separadas só pela busca (`/kanban` e `?quadro=`), precisam de chaves diferentes ali, senão o clique fica sem esqueleto.
- Coluna do Kanban usa `LugarDoCard`: quem mudou de coluna some da origem na hora.
- O traço da aba ativa é um só e desliza (`src/components/ui/tabs.jsx`): não desenhe outro no `TabsTrigger`.

## Validar

- Teste abrir, fechar no meio, clicar durante a saída e com "reduzir movimento" ligado.
