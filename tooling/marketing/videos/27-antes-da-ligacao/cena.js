/**
 * @file Reel "Antes da ligação": quinze segundos contados de verdade. Um facho de luz percorre o
 * painel do negócio e responde ao que importa; quando o relógio zera, a primeira frase está pronta.
 */
const BATIDA = 60 / 100;
const T0 = 3 * BATIDA;
const ZERO = T0 + 15;

export const config = {
  dur: 23,
  tomadas: ['e5-27-painel'],
  trilha: {
    estilo: 'synth_noturno',
    bpm: 100,
    semente: 27,
    volume: 0.85,
    secoes: [
      { ate: T0, energia: 0.3 },
      { ate: T0 + 6, energia: 0.55 },
      { ate: ZERO, energia: 0.85 },
      { ate: ZERO + 1.2, energia: 0, corte: true },
      { ate: 23, energia: 0.6 },
    ],
  },
};

const TINTA = '#0f1b33';
const CORAL = '#f2665c';
const LETRA = "'Plus Jakarta Sans'";
/** O facho: o que se pergunta, a caixa na tela e a aproximação da câmera. */
const PARADAS = [
  { t: 0, texto: 'Quem é?', caixa: [14, 10, 296, 66], zoom: 3.05 },
  { t: 3, texto: 'Quanto vale?', caixa: [32, 122, 224, 68], zoom: 3.3 },
  { t: 5.6, texto: 'Onde parou?', caixa: [320, 128, 134, 64], zoom: 3.4 },
  { t: 8.2, texto: 'O que está|marcado?', caixa: [25, 819, 314, 68], zoom: 3.05 },
  { t: 11.8, texto: 'Pronto.|É só ligar.', caixa: [140, 660, 296, 42], zoom: 3.1 },
];

export function montar({ palco, tl, pecas, som, aoQuadro }) {
  const { criar, frase } = pecas;

  criar(palco, {
    tag: 'style',
    html: '#palco .titulo, #palco .txt { word-spacing: 0.08em }',
  });

  palco.style.background = TINTA;

  const painel = pecas.tela(palco, 'e5-27-painel', {
    moldura: 'solta',
    largura: 1080,
    altura: 1920,
    x: 0,
    y: 0,
    z: 1,
    cursor: false,
  });

  painel.el.style.borderRadius = '0';
  painel.visor.style.borderRadius = '0';
  painel.visor.style.background = TINTA;
  tl.set(painel.el, { autoAlpha: 0 }, 0);

  // A folha continua além da tela gravada, para a câmera centralizar qualquer canto
  criar(painel.filme, {
    classe: 'abs',
    left: 1,
    top: 0,
    width: 479,
    height: 1300,
    boxShadow: '0 0 0 1200px #fff',
  });

  const facho = criar(painel.filme, {
    classe: 'abs',
    zIndex: 3,
    borderRadius: 14,
    boxShadow: `0 0 0 4000px ${TINTA}`,
  });
  const mira = ({ caixa: [x, y, w, h], zoom }, alvoY = 760) => ({
    zoom,
    cx: x + w / 2,
    cy: y + h / 2 + (960 - alvoY) / zoom,
  });
  const quadro = ([left, top, width, height]) => ({ left, top, width, height });

  tl.set(painel.estado, { ...mira(PARADAS[0]) }, 0);
  tl.set(facho, quadro(PARADAS[0].caixa), 0);

  // Abertura: o número já está na tela, do tamanho dela
  const numero = criar(palco, {
    classe: 'abs',
    zIndex: 6,
    left: 60,
    top: 330,
    width: 1000,
    font: `700 700px/1 ${LETRA}`,
    letterSpacing: '-0.07em',
    fontVariantNumeric: 'tabular-nums',
    whiteSpace: 'nowrap',
    color: CORAL,
    transformOrigin: '0 0',
  });
  const abre = frase(palco, 'segundos antes|da ligação', {
    left: 78,
    top: 1050,
    width: 900,
    fontSize: 118,
    whiteSpace: 'nowrap',
    color: '#fff',
    janela: true,
    zIndex: 6,
  });

  aoQuadro((t) => {
    const falta = Math.max(0, Math.min(15, ZERO - t));

    numero.textContent = t < T0 ? '15' : falta.toFixed(1).replace('.', ',');
  });

  tl.fromTo(numero, { scale: 1.08 }, { scale: 1, duration: 0.5, ease: 'expo.out' }, 0);
  som('impacto_macio', 0.02, 0.8);

  tl.to(
    abre.palavras,
    { yPercent: -150, duration: 0.25, stagger: 0.02, ease: 'power3.in' },
    T0 - 0.3,
  );

  tl.to(numero, { y: 650, x: 8, scale: 0.6, duration: 0.6, ease: 'expo.inOut' }, T0 - 0.3);
  tl.set(painel.el, { autoAlpha: 1 }, T0 - 0.05);

  tl.fromTo(
    facho,
    { width: 0, left: 14 },
    { width: PARADAS[0].caixa[2], duration: 0.45, ease: 'expo.out', immediateRender: false },
    T0,
  );

  som('interruptor', T0, 0.7);

  // O relógio bate a cada segundo; nos últimos três, mais forte
  for (let s = 1; s <= 15; s += 1) {
    som('relogio', T0 + s - 0.02, s > 12 ? 0.6 : 0.28);

    if (s > 11 && s < 15) {
      tl.fromTo(
        numero,
        { opacity: 0.45 },
        { opacity: 1, duration: 0.35, immediateRender: false },
        T0 + s,
      );
    }
  }

  PARADAS.forEach((parada, i) => {
    const inicio = T0 + parada.t;
    const fim = T0 + (PARADAS[i + 1]?.t ?? 15);

    if (i) {
      tl.to(painel.estado, { ...mira(parada), duration: 0.7, ease: 'expo.inOut' }, inicio - 0.35);
      tl.to(facho, { ...quadro(parada.caixa), duration: 0.7, ease: 'expo.inOut' }, inicio - 0.35);
      som('sopro_curto', inicio - 0.2, 0.35);
    }

    // Deriva lenta: a mão que segura a luz nunca fica parada
    tl.to(
      painel.estado,
      { zoom: parada.zoom * 1.045, duration: fim - inicio - 0.7, ease: 'none' },
      inicio + 0.35,
    );

    const pergunta = frase(palco, parada.texto, {
      left: 72,
      top: parada.texto.includes('|') ? 260 : 330,
      width: 940,
      fontSize: 132,
      color: '#fff',
      janela: true,
      zIndex: 6,
    });

    tl.from(
      pergunta.palavras,
      { yPercent: 150, duration: 0.45, stagger: 0.05, ease: 'expo.out' },
      inicio + 0.05,
    );

    tl.to(pergunta.palavras, { yPercent: -150, duration: 0.25, ease: 'power3.in' }, fim - 0.35);
  });

  const aviso = criar(palco, {
    classe: 'abs txt',
    html: 'Demonstração em ambiente de teste',
    left: 78,
    top: 1450,
    zIndex: 6,
    font: '500 36px Inter',
    color: '#93a2bf',
  });

  tl.fromTo(aviso, { opacity: 0 }, { opacity: 1, duration: 0.3 }, T0 + 0.3);

  // Zero: a luz apaga e a conversa começa com o que estava na tela
  tl.set([painel.el, aviso], { autoAlpha: 0 }, ZERO);
  tl.to(numero, { opacity: 0, duration: 0.2 }, ZERO + 0.45);
  som('interruptor', ZERO, 0.8);

  const alo = frase(palco, 'Alô,|Gustavo?', {
    left: 70,
    top: 320,
    width: 1000,
    fontSize: 211,
    lineHeight: 1,
    color: '#fff',
    janela: true,
    zIndex: 7,
  });
  const motivo = frase(palco, 'Sobre a nossa reunião|de *terça,* *às* *10h…*', {
    left: 74,
    top: 830,
    width: 940,
    fontSize: 88,
    lineHeight: 1.2,
    color: '#fff',
    '--destaque': CORAL,
    janela: true,
    zIndex: 7,
  });
  const salve = frase(palco, 'Salve para abrir antes|da próxima ligação.', {
    left: 78,
    top: 1240,
    width: 900,
    fontSize: 60,
    lineHeight: 1.25,
    color: '#c9d2e3',
    janela: true,
    zIndex: 7,
  });
  const tAlo = ZERO + 0.7;

  tl.from(alo.palavras, { yPercent: 150, duration: 0.5, stagger: 0.14, ease: 'expo.out' }, tAlo);

  tl.from(
    motivo.palavras,
    { yPercent: 150, duration: 0.45, stagger: 0.07, ease: 'expo.out' },
    tAlo + 1.2,
  );

  tl.from(
    salve.palavras,
    { yPercent: 150, duration: 0.45, stagger: 0.04, ease: 'expo.out' },
    tAlo + 2.8,
  );

  som('impacto_macio', tAlo, 0.7);
  som('plim', tAlo + 1.2, 0.35);

  return config.dur;
}
