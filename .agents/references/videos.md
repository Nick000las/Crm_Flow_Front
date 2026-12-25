# Padrão dos vídeos do Matiz

Medidas tiradas dos 36 Reels aprovados. Os moldes estão em `tooling/marketing/kit/moldes/series.json`, e `node kit/conferir.mjs` cobra o que é mensurável. Cor, letra e tom vêm do [guia da marca](../../docs/Matiz__Guia_de_identidade_e_persona_da_marca.md).

## Séries

| Molde             | Série                  | Duração | Voz | Cor      | Como conta a história                                    |
| ----------------- | ---------------------- | ------- | --- | -------- | -------------------------------------------------------- |
| `recurso`         | Recurso em 15 segundos | 10–18 s | não | azul     | um gesto muda um componente; a câmera mostra o resultado |
| `como-faz`        | Como faz               | 25–45 s | sim | turquesa | três passos numerados com o mesmo objeto                 |
| `lancamento`      | Lançamento             | 40–60 s | sim | azul     | um caso do problema ao fim, com dia e nome de pessoa     |
| `poucas-palavras` | Em poucas palavras     | 15–22 s | não | violeta  | a letra faz o que a frase diz; claro e escuro alternam   |
| `pov`             | POV do comercial       | 15–22 s | não | coral    | um objeto do escritório conta a piada                    |
| `dica`            | Dica de funil          | 30–45 s | sim | âmbar    | um diagrama só, que cresce; serve com qualquer sistema   |
| `rodada`          | Rodada de recursos     | 30–45 s | não | folha    | um bloco por recurso, com enquadramentos diferentes      |
| `marca`           | Por dentro da marca    | 15–30 s | sim | azul     | uma forma simples atravessa todas as cenas               |

Série nova: some em `series.json` com cor, duração, batidas e exemplar, e nesta tabela.

## Quadro

- Vídeo de 1080×1920, 30 quadros por segundo. Texto essencial entre x 70 e 1010 e entre y 270 e 1250.
- Capa de 1080×1920 com o essencial entre y 240 e 1680. Post e carrossel de 1080×1440, com margem de 80 px.
- Título em Plus Jakarta Sans 600, de 96 a 190 px; palavra gigante, de 200 a 330 px. Apoio em Inter 500, de 40 a 52 px. Nada abaixo de 32 px; texto da interface que importa, 30 px ou mais.
- Perto de 60% claro (Névoa ou branco), 30% Tinta e 10% de cor. A cor cheia só passa, por até 1 s.
- A cor da série fica no ponto e em detalhes; frase não tem palavra colorida.
- Fora do padrão: gradiente, brilho, partícula, vidro, 3D, tela inclinada, emoji, moldura decorativa, três cartões lado a lado, logotipo no canto.

## Movimento

| Ação                       | Curva                      | Duração                            |
| -------------------------- | -------------------------- | ---------------------------------- |
| Componente chega           | `expo.out` ou `power4.out` | 0,5–0,9 s                          |
| Câmera ou cursor viaja     | `power3.inOut`             | 0,85–1,15 s                        |
| Sai de cena                | `power3.in` ou `power2.in` | 0,2–0,3 s                          |
| Frase entra por palavra    | desfoque de 8 px até 0     | 0,16 s cada, com 0,08 s entre elas |
| Frase do fecho sobe        | `power4.out`               | 0,6 s, com 0,1 s entre palavras    |
| Clique                     | escala 0,86 e volta        | 0,09 s e 0,14 s                    |
| Ponto cresce e vira a cena | `power3.in`                | 0,62 s                             |

- Algo novo a cada 2 ou 3 s. Frase parada por 0,5 s mais 0,3 s por palavra.
- Um elemento principal por cena; o cartão entra inteiro, sem o conteúdo entrar de novo.
- Mesmo fundo: corte seco ou o objeto continua. Fundo novo: o ponto, o cartão ou o clique abre a cena.
- O número muda em cena, no instante em que o objeto pousa.
- Nada de quique, laço infinito, sorteio, relógio do computador ou transição CSS: o mesmo instante dá sempre a mesma imagem.

## Som

- Mudo: por volta de 5 efeitos a cada 10 s. Narrado: 2. Corte seco e viagem do cursor ficam em silêncio.
- Volume dos efeitos entre 0,25 e 0,55. Clique só em clique real; `pop-suave` quando número ou selo pousa; `whoosh-curto` no movimento mais rápido.
- Uma trilha por vídeo, com licença em `tooling/marketing/LICENCAS.md`; vídeos vizinhos no calendário não repetem.
- A virada da trilha cai na revelação, entre 30% e 60% do vídeo.
- Entrega em -14 LUFS, com pico até -1 dB; `kit/finalizar.py` mede e corrige.

## Texto e legenda

- Trate por "você", com verbo direto e o cliente como sujeito. Termo fixo: "negócio" não vira "oportunidade".
- Fora do padrão: "não é X, é Y", travessão na arte, pergunta que se responde, lista de negações, moral no fim.
- Uma chamada por peça: "Salve para…", "Mostre para…", "Fale com a gente pelo direct", "Conheça o Matiz".
- Legenda falada: placa de até duas linhas, em y 1130, com 46 px, sem quebrar em palavra de ligação (`kit/narracao.py` cuida).
- Legenda do post: começa pela situação, não repete a tela, termina na chamada e leva 5 hashtags.
