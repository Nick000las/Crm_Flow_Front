# Oficina de vídeos e artes do Matiz

Aqui nascem os Reels, posts e carrosséis de `docs/marketing/`. Cor, letra e texto seguem o [guia da marca](../../docs/Matiz__Guia_de_identidade_e_persona_da_marca.md); o que podemos afirmar está em [funcionalidades](../../docs/marketing/funcionalidades.md); séries, público e ritmo, na [estratégia](../../docs/marketing/estrategia.md).

Cada vídeo é uma página HTML com uma linha do tempo GSAP, exportada pelo [HyperFrames](https://github.com/heygen-com/hyperframes). O mesmo instante dá sempre a mesma imagem. A interface que aparece usa as classes e os rótulos do sistema, com dados fictícios.

| Pasta                               | O que tem                                                                                          |
| ----------------------------------- | -------------------------------------------------------------------------------------------------- |
| `kit/`                              | marca (`matiz.*`), interface do sistema (`ui.*`, guia em `UI.md`) e os programas de exportação     |
| `filmes/NN-nome/`                   | `index.html` (o vídeo), `capa.html`, `SPEC.md` (plano a plano), `som.json` (trilha) e `ficha.json` |
| `artes/posts/`, `artes/carrosseis/` | `arte.html` (uma `.lamina` por imagem) e `ficha.json`                                              |
| `roteiros/`                         | texto e tempos dos Reels narrados                                                                  |
| `trilhas.json`, `LICENCAS.md`       | músicas e efeitos usados, com origem e licença                                                     |
| `calendario.json`                   | a ordem das publicações                                                                            |
| `demo/`                             | ambiente de demonstração, para conferir telas                                                      |

## Preparar

1. `npm install` nesta pasta. As dependências são só daqui.
2. Um Python com `Pillow`; aponte em `MKT_PYTHON`.
3. Baixe os sons listados em `LICENCAS.md` (não ficam no repositório) e aponte `MKT_SOM` para a pasta dos efeitos `.wav` e `MKT_TRILHAS` para a pasta que tem `trilhas.json` e `musica/`.
4. `export HYPERFRAMES_NO_TELEMETRY=1 DO_NOT_TRACK=1` e `MKT_MODULOS="$PWD/node_modules"`.

## Comandos

| Comando                                                                             | Para quê                                                                          |
| ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `bash kit/novo.sh filmes/NN-nome`                                                   | copiar letras, kit, GSAP e efeitos para a peça (rode de novo quando o kit mudar)  |
| `npx hyperframes@0.10.69 check --json`, na pasta do filme                           | achar texto cortado, fora da área segura ou erro de tempo                         |
| `npx hyperframes@0.10.69 render --quality draft -o rascunho.mp4`, na pasta do filme | ver uma versão rápida                                                             |
| `python -I kit/folha.py rascunho.mp4 folha.jpg 2`                                   | juntar os quadros em uma imagem para revisar                                      |
| `python -I kit/narracao.py filmes/NN-nome roteiros/NN-nome.json tempos.json`        | acertar cenas e legendas pelo tempo da voz                                        |
| `bash kit/entregar.sh NN-nome`                                                      | exportar o Reel final com música e capa                                           |
| `node kit/arte.mjs artes/posts/NN-nome/arte.html saida lamina`                      | exportar um post ou carrossel                                                     |
| `node kit/ui-montar.mjs`                                                            | refazer `ui.css` e `ui.js` depois de mudar `kit/ui-fonte/` ou as telas do sistema |
| `node kit/fichas.mjs`                                                               | gerar as fichas e o calendário e acusar o que falta                               |

## Regras de vídeo

- **Abertura:** o quadro 0 já tem frase ou produto. Logotipo só no fim, e nem sempre.
- **Área segura:** texto essencial entre 70 e 1010 px na horizontal e entre 270 e 1250 px na vertical. A interface pode continuar para baixo.
- **Leitura:** título parado por 0,5 s mais 0,3 s por palavra. Texto da interface que importa com 30 px ou mais.
- **Interface:** nunca invente campo, botão, número ou rótulo. Esconder partes pode.
- **Cor:** perto de 60% claro, Tinta como contraste e a cor da série no ponto e em detalhes.
- **Movimento:** tudo tem causa, e as transições variam. Nada de `Date`, `Math.random`, `setTimeout` ou transição CSS.
- **Som:** poucos efeitos, só em ação visível. A trilha vira no `momento` do `som.json`, e a entrega sai em -14 LUFS.
- **Teste:** peça de WhatsApp ou bot leva "Demonstração em ambiente de teste".
- **Honestidade:** nada de resultado, cliente, integração ou recurso que não exista.
- **Revisão:** olhe a folha e as artes exportadas antes de entregar.

## Ambiente de demonstração

Só é preciso para conferir uma tela antes de criar ou atualizar uma peça do kit; os vídeos atuais não usam gravação. Roda inteiro nesta máquina (Docker), com dados fictícios, sem ler o `.env` e sem saída para a internet.

```bash
export MKT_DEMO=~/matiz-demo                      # pasta de trabalho, fora do repositório
bash demo/demonstracao.sh preparar                # cria tudo, com as empresas e1 a e8
bash demo/demonstracao.sh mais comercial          # orçamentos, previsão, motivos de perda
bash demo/demonstracao.sh mais configuracoes      # formulários, distribuição, permissões
EMPRESAS=e6 bash demo/demonstracao.sh mais atendimento
bash demo/demonstracao.sh parar                   # ou subir, ou apagar
```

- O que se altera na demonstração fica alterado: planeje a ordem ou desfaça pela tela.
- `demo/tomada.js` filma uma tela quadro a quadro e `kit/tomada_mp4.py` transforma a filmagem em MP4, se um vídeo precisar de gravação.
- `comercial` entra uma vez por empresa, antes de `atendimento`. As tarefas que ele deixa abertas impedem os leads de esfriar: antecipe a data de uma delas para o painel "Leads esfriando" ter conteúdo.
- O bot não responde sem aprovação: a conversa do Edson existe só para teste e não pode aparecer em vídeo.
- O quadro de negócios só monta as colunas à vista: role até a coluna antes de procurar o cartão.
- Lista de `<select>` aberta e calendário nativo não saem na captura.
