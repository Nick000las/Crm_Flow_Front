/**
 * @file Reel "O Kanban da equipe": o quadro inteiro deita na diagonal e a câmera o atravessa como quem
 * corre atrás da entrega. As faixas inclinadas fazem as perguntas e o cartão responde.
 */
const BATIDA = 60 / 94;
const GIRO = -8;

export const config = {
  dur: 25.5,
  tomadas: ['e5-29-quadro'],
  trilha: {
    estilo: 'samba_leve',
    bpm: 94,
    semente: 29,
    volume: 0.85,
    secoes: [
      { ate: 2 * BATIDA, energia: 0.7 },
      { ate: 4 * BATIDA, energia: 0, corte: true },
      { ate: 12 * BATIDA, energia: 0.6 },
      { ate: 20.5, energia: 0.85 },
      { ate: 25.5, energia: 0.7 },
    ],
  },
};

const TINTA = '#0f1b33';
const FOLHA = '#3fae5a';
const LETRA = "'Plus Jakarta Sans'";
/** Caixa do cartão na coluna "Em rota", em pixels da tela gravada. */
const CARTAO = { x: 1279, y: 189, w: 283, h: 207 };

export async function montar({ palco, tl, pecas, som, aoQuadro }) {
  const { criar, frase } = pecas;

  criar(palco, {
    tag: 'style',
    html: '#palco .titulo, #palco .txt { word-spacing: 0.08em }',
  });

  palco.style.background = '#fff';

  // O quadro deitado: o visor é maior que a tela para a diagonal não mostrar canto
  const quadro = pecas.tela(palco, 'e5-29-quadro', {
    moldura: 'solta',
    largura: 1500,
    altura: 2240,
    x: -210,
    y: -160,
    z: 1,
  });

  Object.assign(quadro.el.style, {
    borderRadius: '0',
    boxShadow: 'none',
    transform: `rotate(${GIRO}deg)`,
  });

  quadro.visor.style.borderRadius = '0';

  const folga = criar(quadro.filme, {
    classe: 'abs',
    left: 0,
    top: 0,
    width: 2000,
    height: 940,
    boxShadow: '0 0 0 1500px #ffffff',
  });
  /** Leva o ponto da tela gravada até a altura `naTela` do vídeo. */
  const mira = (x, y, zoom, naTela = 960) => ({ zoom, cx: x, cy: y + (960 - naTela) / zoom });
  const camera = (t, dur, alvo, ease = 'expo.inOut') =>
    tl.to(quadro.estado, { ...alvo, duration: dur, ease }, t);

  // Faixas inclinadas: a mesma peça abre, pergunta e fecha
  const faixa = ({ texto, top, altura, fundo, cor, tamanho, z = 6, left = 150 }) => {
    const el = criar(palco, {
      classe: 'abs',
      left: -200,
      top,
      width: 1480,
      height: altura,
      background: fundo,
      zIndex: z,
      transform: `rotate(${GIRO}deg)`,
      overflow: 'hidden',
    });

    criar(el, {
      classe: 'abs txt',
      html: texto,
      left: 200 + left,
      top: altura / 2 - tamanho * 0.64,
      font: `700 ${tamanho}px/1.2 ${LETRA}`,
      letterSpacing: '-0.04em',
      whiteSpace: 'nowrap',
      color: cor,
    });

    return el;
  };

  // 1. "Ganhou." já ocupa a tela; a pergunta corta por cima
  const ganhou = faixa({
    texto: 'Ganhou.',
    top: -400,
    altura: 2720,
    fundo: FOLHA,
    cor: TINTA,
    tamanho: 250,
    z: 8,
    left: 66,
  });

  tl.fromTo(
    ganhou.firstChild,
    { scale: 0.9, transformOrigin: '0 50%' },
    { scale: 1, duration: 0.5, ease: 'expo.out' },
    0,
  );

  som('sucesso', 0.02, 0.6);

  const agora = faixa({
    texto: 'E agora?',
    top: -400,
    altura: 2720,
    fundo: TINTA,
    cor: '#fff',
    tamanho: 220,
    z: 9,
    left: 66,
  });
  const tAgora = 2 * BATIDA;
  const tAbre = 4 * BATIDA;

  tl.from(agora, { x: 1700, duration: 0.45, ease: 'expo.out' }, tAgora);
  som('sopro_curto', tAgora, 0.5);
  tl.set(ganhou, { autoAlpha: 0 }, tAgora + 0.5);
  tl.to(agora, { x: -1700, duration: 0.55, ease: 'expo.in' }, tAbre - 0.4);
  som('sopro_longo', tAbre - 0.3, 0.5);

  // 2. A câmera atravessa as cinco colunas
  tl.set(quadro.estado, { t: 0.3, ...mira(330, 440, 2.05, 860) }, 0);
  camera(tAbre - 0.25, 1.1, mira(700, 400, 2.05, 860), 'power2.out');
  camera(tAbre + 0.85, 2.5, mira(1420, 330, 2.05, 800), 'power2.inOut');

  const TOP = 1200;
  const pergunta = (texto, inicio, fim, extra = {}) => {
    const el = faixa({
      texto,
      top: TOP,
      altura: 200,
      fundo: FOLHA,
      cor: TINTA,
      tamanho: 112,
      z: 6,
      left: 76,
      ...extra,
    });

    tl.from(el, { x: 1700, duration: 0.5, ease: 'expo.out' }, inicio);
    tl.to(el, { x: -1700, duration: 0.35, ease: 'expo.in' }, fim - 0.3);
    som('sopro_curto', inicio, 0.35);
  };
  const tAbreCartao = tAbre + 3.45;

  pergunta('A entrega tem quadro', tAbre + 0.35, tAbreCartao + 0.5, { tamanho: 92 });

  // 3. O cartão abre e responde
  camera(tAbreCartao - 0.2, 0.6, mira(1420, 300, 2.5, 760));

  const aberto = quadro.tocar(tAbreCartao, { de: 0.45, ate: 'aberto', velocidade: 1.1 });
  const tQuem = aberto - 0.55;

  // O fundo escurece junto com a janela do sistema
  tl.to(folga, { boxShadow: '0 0 0 1500px #aaabad', duration: 0.25 }, tQuem);
  camera(tQuem, 0.65, mira(745, 400, 3.4, 780));
  pergunta('Quem entrega?', tQuem + 0.25, tQuem + 1.95);

  const tQuando = tQuem + 1.75;

  camera(tQuando, 0.6, mira(960, 425, 3.4, 780));
  pergunta('Até quando?', tQuando + 0.25, tQuando + 1.95);

  const tFalta = tQuando + 1.75;

  camera(tFalta, 0.6, mira(600, 745, 3.1, 800));
  pergunta('O que falta?', tFalta + 0.25, tFalta + 2.75);

  const marcou = quadro.tocar(tFalta + 0.45, { de: 'aberto', ate: 3.95, velocidade: 0.95 });

  // A resposta de cada pergunta ganha um contorno na cor da faixa
  for (const [inicio, fim, x, y, w, h] of [
    [tQuem + 0.6, tQuando + 0.1, 675, 387, 199, 38],
    [tQuando + 0.6, tFalta + 0.1, 886, 387, 199, 38],
    [tFalta + 0.6, marcou - 0.1, 449, 774, 652, 50],
  ]) {
    const marca = quadro.contorno({ x, y, w, h }, { cor: FOLHA, folga: 5, raio: 14, espessura: 4 });

    tl.fromTo(
      marca,
      { clipPath: 'inset(0 100% 0 0)' },
      { clipPath: 'inset(0 0% 0 0)', duration: 0.35, ease: 'power2.inOut' },
      inicio,
    );

    tl.to(marca, { opacity: 0, duration: 0.15 }, fim);
    som('marcador', inicio, 0.45);
  }

  // 4. Salva, fecha e leva o cartão para a última coluna
  camera(marcou - 0.15, 0.5, mira(930, 880, 2.5, 860));

  const clicou = quadro.tocar(marcou, { de: 3.95, ate: 4.75, velocidade: 0.85 });
  const salvou = quadro.tocar(clicou, { de: 4.75, ate: 5.5, velocidade: 1.5 });

  tl.to(folga, { boxShadow: '0 0 0 1500px #ffffff', duration: 0.2 }, salvou - 0.5);
  camera(salvou - 0.45, 0.7, mira(1590, 330, 2.3, 760));

  const levou = quadro.tocar(salvou, { de: 5.5, ate: 9.2, velocidade: 1.25 });

  pergunta('Arraste para Entregue', salvou + 0.35, levou + 0.1, { tamanho: 92 });

  // O cartão acompanha a mão, como o navegador mostra ao arrastar
  const { cliques, cursor, quadros } = quadro.dados;
  const [pegou, soltou] = [cliques[3], cliques[4]];
  const foto = new Image();

  foto.src = `/cache/tomadas/e5-29-quadro/${quadros[Math.round(6.6 * 30)]}.jpg`;
  await foto.decode();

  const naMao = criar(quadro.filme, {
    classe: 'abs',
    width: CARTAO.w,
    height: CARTAO.h,
    zIndex: 4,
    borderRadius: 10,
    background: `url(${foto.src}) -${CARTAO.x}px -${CARTAO.y}px / 2000px 940px`,
    boxShadow: '0 18px 40px -12px rgb(15 27 51 / 45%)',
    transformOrigin: '50% 40%',
  });
  const [x0, y0] = cursor[Math.round(pegou * 30)];

  aoQuadro(() => {
    const t = quadro.estado.t;
    const viva = t > pegou + 0.05 && t < soltou;
    const [x, y] = cursor[Math.min(cursor.length - 1, Math.round(t * 30))];

    naMao.style.visibility = viva ? 'visible' : 'hidden';
    naMao.style.left = `${CARTAO.x + x - x0}px`;
    naMao.style.top = `${CARTAO.y + y - y0}px`;
    naMao.style.transform = `rotate(${Math.min(4, (t - pegou) * 12)}deg)`;
  });

  // 5. O sistema pergunta do prazo; um clique e o cartão fica em dia
  tl.to(folga, { boxShadow: '0 0 0 1500px #aaabad', duration: 0.2 }, levou + 0.1);
  camera(levou, 0.6, mira(1000, 470, 2.25, 860));

  const perguntou = quadro.tocar(levou, { de: 9.2, ate: 10.75, velocidade: 0.95 });

  tl.to(folga, { boxShadow: '0 0 0 1500px #ffffff', duration: 0.2 }, perguntou);
  camera(perguntou - 0.05, 0.6, mira(1735, 295, 3.2, 860));

  const chegou = quadro.tocar(perguntou, { de: 10.75, ate: 12.5 });

  // 6. Fecha com a mesma faixa da abertura, agora com a entrega feita
  const tFim = chegou - 0.1;
  const entregue = faixa({
    texto: 'Entregue.',
    top: -400,
    altura: 2720,
    fundo: FOLHA,
    cor: TINTA,
    tamanho: 214,
    z: 10,
    left: 66,
  });

  entregue.firstChild.style.top = '980px';
  tl.from(entregue, { x: 1700, duration: 0.5, ease: 'expo.out' }, tFim);
  som('sopro_curto', tFim, 0.5);
  som('sucesso', tFim + 0.25, 0.6);

  const mande = frase(entregue, 'Mande para quem|cuida da entrega.', {
    left: 276,
    top: 1290,
    width: 1000,
    fontSize: 92,
    whiteSpace: 'nowrap',
    color: TINTA,
    janela: true,
  });

  tl.from(
    mande.palavras,
    { yPercent: 150, duration: 0.5, stagger: 0.06, ease: 'expo.out' },
    tFim + 1,
  );

  return tFim + 4.2;
}
