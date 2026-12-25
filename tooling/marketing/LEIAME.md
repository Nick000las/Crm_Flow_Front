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

## Criar um vídeo no padrão

```bash
node kit/criar.mjs recurso 37-nome-do-video "Nome do vídeo"   # cria a pasta no molde da série
bash kit/novo.sh filmes/37-nome-do-video                      # copia letras, kit e efeitos
node kit/conferir.mjs 37-nome-do-video                        # acusa o que falta ou foge do padrão
```

Moldes: `recurso`, `como-faz`, `lancamento`, `poucas-palavras`, `pov`, `dica`, `rodada` e `marca`. Os narrados criam também o roteiro. O que nasce entre colchetes, as frases e o cartão de exemplo são para trocar.

O método está na [skill de vídeos](../../.agents/skills/videos/SKILL.md), e as medidas, no [padrão dos vídeos](../../.agents/references/videos.md).

## Skills usadas

São instruções para a IA, instaladas em `~/.claude/skills/`. Não entram no sistema.

| Etapa                   | Skills                                                          | Origem                                                                            |
| ----------------------- | --------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Ideia e texto           | `ad-creative`, `social`, `copywriting`, `video`                 | [coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills) |
| Cortar vício de IA      | `no-ai-slop`                                                    | [petergyang/no-ai-slop](https://github.com/petergyang/no-ai-slop)                 |
| Direção, quadro e ritmo | `motion-art-direction`, `shot-composition`, `beat-sync-editing` | [iart-ai/motion-design-skills](https://github.com/iart-ai/motion-design-skills)   |
| Vídeo                   | `hyperframes` e as que vêm com ela                              | [heygen-com/hyperframes](https://github.com/heygen-com/hyperframes)               |
| Animação                | `gsap-core`, `gsap-timeline`, `gsap-plugins`                    | [greensock/gsap-skills](https://github.com/greensock/gsap-skills)                 |
| Coreografia e revisão   | `choreograph`, `review-animations`                              | [emilkowalski/skills](https://github.com/emilkowalski/skills)                     |
| Som                     | `real-sound`                                                    | [leonxlnx/earshot](https://github.com/leonxlnx/earshot)                           |
| Artes paradas           | `canvas-design`                                                 | [anthropics/skills](https://github.com/anthropics/skills)                         |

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
