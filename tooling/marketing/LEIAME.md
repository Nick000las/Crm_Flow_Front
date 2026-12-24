# Oficina de vídeos e artes do Matiz

Aqui nascem os Reels, posts e carrosséis de `docs/marketing/`. A interface que aparece nos materiais é a do sistema de verdade, filmada em um ambiente de demonstração com dados fictícios. Quem manda em cor, letra e texto é o [guia da marca](../../docs/Matiz__Guia_de_identidade_e_persona_da_marca.md); o que podemos afirmar está em [funcionalidades](../../docs/marketing/funcionalidades.md).

## Como funciona

1. **Tomada** (`motor/tomada.js`): o Playwright usa o sistema de demonstração e filma quadro a quadro, com o relógio da página sob controle. Guarda também o cursor, os cliques e as `marcas` (onde está cada elemento).
2. **Cena** (`videos/NN-nome/cena.js`): uma linha do tempo GSAP em um palco de 1080×1920. O instante `t` dá sempre a mesma imagem.
3. **Som** (`som/`): trilha, efeitos e narração gerados por nós, livres de direitos.
4. **Exportação** (`motor/renderizar.js`): MP4 H.264 a 30 quadros por segundo, som em -14 LUFS.

| Pasta                                               | O que tem                                                                                                    |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `videos/NN-nome/`                                   | `cena.js` (o vídeo), `tomadas.js` (o que filmar no sistema), `capa.js`, `ficha.json`                         |
| `artes/posts/NN-nome/`, `artes/carrosseis/NN-nome/` | `arte.js` (uma função por lâmina) e `ficha.json`                                                             |
| `palco/`                                            | peças reutilizáveis: texto em palavras, tela com câmera, contorno, holofote, legenda, traço, contador, marca |
| `demo/`                                             | sobe o ambiente de demonstração e cria as empresas fictícias                                                 |
| `calendario.json`                                   | a ordem das publicações                                                                                      |

## Comandos

Rode dentro desta pasta, depois de `npm install` (as dependências são só daqui, não entram no sistema) e de preparar o Python (`som/LEIAME.md`).

| Comando                                                     | Para quê                                                                 |
| ----------------------------------------------------------- | ------------------------------------------------------------------------ |
| `node videos/NN-nome/tomadas.js`                            | filmar as telas do vídeo (precisa do ambiente de demonstração no ar)     |
| `node motor/renderizar.js NN-nome --folha`                  | ver 24 quadros de uma vez                                                |
| `node motor/renderizar.js NN-nome --quadros 1.2,8`          | ver instantes em tamanho real (`--areas` mostra o que o Instagram cobre) |
| `node motor/renderizar.js NN-nome --conferir`               | achar texto cortado, pequeno ou em área coberta                          |
| `node motor/renderizar.js NN-nome`                          | exportar para `docs/marketing/reels/`                                    |
| `node motor/renderizar.js NN-nome --som`                    | refazer só o som do MP4 já exportado                                     |
| `node motor/artes.js capa/NN-nome`                          | exportar a capa do Reel                                                  |
| `node motor/artes.js posts/NN-nome` ou `carrosseis/NN-nome` | exportar a arte                                                          |
| `node motor/fichas.js`                                      | gerar as fichas e o calendário e acusar o que falta                      |

## Ambiente de demonstração

Só é preciso para filmar telas; refazer uma cena, uma arte ou o som usa o que já está no cache. Roda inteiro nesta máquina (Docker), com dados fictícios, sem ler o `.env` e sem saída para a internet.

```bash
export MKT_DEMO=~/matiz-demo                      # pasta de trabalho, fora do repositório
bash demo/demonstracao.sh preparar                # cria tudo, com as empresas e1 a e8
bash demo/demonstracao.sh mais comercial          # orçamentos, previsão, motivos de perda
bash demo/demonstracao.sh mais configuracoes      # formulários, distribuição, permissões
EMPRESAS=e6 bash demo/demonstracao.sh mais atendimento
bash demo/demonstracao.sh parar                   # ou subir, ou apagar
```

- Cada `tomadas.js` usa a sua empresa. O que a filmagem altera fica alterado: planeje a ordem ou desfaça pela tela.
- `comercial` entra uma vez por empresa, antes de `atendimento`. As tarefas que ele deixa abertas impedem os leads de esfriar: antecipe a data de uma delas para o painel "Leads esfriando" ter conteúdo.
- O bot não responde sem aprovação: a conversa do Edson existe só para teste e não pode aparecer em vídeo.
- O quadro de negócios só monta as colunas à vista: role até a coluna antes de procurar o cartão.
- Lista de `<select>` aberta e calendário nativo não saem na captura.

## Escrever uma cena

```js
export const config = {
  dur: 18,
  tomadas: ['e1-arrastar'],
  trilha: {
    estilo: 'lofi_manha',
    bpm: 84,
    semente: 3,
    volume: 0.8,
    secoes: [{ ate: 18, energia: 0.7 }],
  },
  narracao: [{ id: 'abre', texto: 'Seu funil tem nome próprio.', voz: 'faber', velocidade: 1 }],
};

export function montar({ palco, tl, gsap, pecas, som, falar, vozes, aoQuadro }) {
  const fim = falar('abre', 0.4); // devolve quando a fala termina
  const titulo = pecas.frase(palco, 'Seu funil, *do seu jeito.*', {
    left: 90,
    top: 300,
    width: 800,
    fontSize: 110,
    janela: true,
  });
  tl.from(
    titulo.palavras,
    { yPercent: 110, stagger: 0.06, duration: 0.6, ease: 'power4.out' },
    0.2,
  );
  const tela = pecas.tela(palco, 'e1-arrastar', {
    moldura: 'celular',
    largura: 620,
    x: 230,
    y: 640,
  });
  tela.tocar(1, { de: 0, ate: 'soltou', velocidade: 1.2 });
  tela.camera(2, 0.8, 'cartao', { folga: 1.6 });
  som('sopro_curto', 0.2);
  return 18; // duração em segundos
}
```

- Tudo depende só de `t`: nada de `Date`, `Math.random`, `setTimeout` ou animação CSS. Para sortear, `pecas.sorteio(semente)`.
- Movimento por quadro (partículas, órbitas) vai em `aoQuadro((t) => …)`.
- Com `janela: true`, a palavra entra de `yPercent: 115` e sai para `-150` (menos que isso deixa resto de acento).
- Um elemento que entra depois precisa começar escondido: `tl.set(el, { autoAlpha: 0 }, 0)`. Não ponha outro `set` de `autoAlpha` no mesmo instante 0: o elemento fica invisível.

## Regras de vídeo

- **Área segura:** texto entre 60 e 1020 px na horizontal e entre 220 e 1500 px na vertical (o essencial, acima de 1300); à direita, abaixo de 900 px, não passe de 940. O fundo e as telas podem sangrar.
- **Primeiro segundo:** já há movimento e uma frase que interessa a quem vende. Logotipo só no fim, e nem sempre.
- **Leitura:** título de 84 px ou mais, apoio de 44 ou mais. Cada texto fica pelo menos 0,35 s por palavra depois de entrar.
- **Tela do sistema:** sempre aproximada no que importa. Se não dá para ler no celular, a câmera chega mais perto.
- **Cor:** 60% Névoa ou branco, 30% Tinta, 10% de destaque, com um destaque só por peça. Coral, âmbar, turquesa e verde não viram texto sobre fundo claro.
- **Movimento:** cada entrada tem motivo e curva própria; corte no tempo da música. Sem quique exagerado, brilho, 3D gratuito nem partículas de enfeite.
- **Fim:** varie. Pode ser CTA, volta ao começo (loop), frase seca ou marca. O ponto colorido do logotipo é o elemento fixo que costura a série.
- **Tamanho:** até 8 MB por Reel. O 36 sai do motor com 11 MB e foi recomprimido com `-crf 24.5` no `libx264`, com o som copiado: repita isso se o reexportar.
- **Honestidade:** nada de número de resultado, cliente, integração ou recurso que não exista. Dado na tela é fictício.
