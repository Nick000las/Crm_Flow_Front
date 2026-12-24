/**
 * @file Reel "O molde": etapas de uma empresa de verdade não cabem nas casas iguais de um CRM
 * rígido. Quando a forma cede, o processo se encaixa e vira a marca.
 */
export const config = {
  dur: 16,
  trilha: {
    estilo: 'marimba_curiosa',
    bpm: 104,
    semente: 27,
    volume: 0.8,
    secoes: [
      { ate: 2.6, energia: 0.3 },
      { ate: 7.6, energia: 0.55 },
      { ate: 8.4, energia: 0, corte: true },
      { ate: 16, energia: 0.9 },
    ],
  },
};

const ETAPAS = [
  { nome: 'Visita técnica', largura: 560, casa: 0 },
  { nome: 'Amostra', largura: 380, casa: 1 },
  { nome: 'Dono aprova', largura: 500, casa: 2 },
  { nome: 'Pedido mínimo', largura: 580, casa: 3 },
];
const TOPO = 700;
const PASSO = 190;
const ALTURA = 150;

export function montar({ palco, tl, pecas, som }) {
  const { criar, frase } = pecas;
  const fundo = criar(palco, { classe: 'camada', background: '#0f1b33' });

  // 1. A afirmação
  const abre = frase(palco, 'Nenhuma empresa|vende *igual* a outra.', {
    left: 80,
    top: 760,
    width: 920,
    fontSize: 104,
    color: '#fff',
    janela: true,
    '--destaque': '#7d9bff',
  });

  tl.from(abre.palavras, { yPercent: 115, duration: 0.7, stagger: 0.07, ease: 'expo.out' }, 0.05);

  tl.to(
    abre.el,
    { y: -480, scale: 0.68, transformOrigin: '0 0', duration: 0.8, ease: 'expo.inOut' },
    2,
  );

  som('sopro_curto', 0.05, 0.5);
  som('sopro_longo', 2, 0.4);

  // 2. O molde: quatro casas iguais
  const casas = ETAPAS.map((_, i) =>
    criar(palco, {
      classe: 'abs',
      left: 540 - 150,
      top: TOPO + i * PASSO,
      width: 300,
      height: ALTURA,
      borderRadius: 34,
      border: '6px dashed #7486a8',
    }),
  );

  tl.from(casas, { scale: 0, duration: 0.45, stagger: 0.07, ease: 'back.out(1.4)' }, 2.5);
  casas.forEach((_, i) => som('pop', 2.55 + i * 0.07, 0.3));

  const pecasDoProcesso = ETAPAS.map((etapa) =>
    criar(palco, {
      classe: 'abs txt',
      html: etapa.nome,
      left: 540 - etapa.largura / 2,
      top: 0,
      width: etapa.largura,
      height: ALTURA,
      borderRadius: 34,
      background: '#fff',
      color: '#0f1b33',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      font: "600 60px 'Plus Jakarta Sans'",
      letterSpacing: '-0.03em',
      whiteSpace: 'nowrap',
    }),
  );

  tl.set(pecasDoProcesso, { y: -260 }, 0);

  const tortos = [-7, 5, -4, 8];

  pecasDoProcesso.forEach((peca, i) => {
    const t = 3.3 + i * 0.72;
    const alvo = TOPO + i * PASSO;

    tl.to(peca, { y: alvo - 46, duration: 0.38, ease: 'power3.in' }, t);

    // Bate na casa pequena, tenta de novo e fica torta.
    tl.to(
      peca,
      { y: alvo - 74, rotation: tortos[i] * 0.4, duration: 0.12, ease: 'power2.out' },
      t + 0.38,
    );

    tl.to(peca, { y: alvo - 28, rotation: tortos[i], duration: 0.16, ease: 'power2.in' }, t + 0.5);
    tl.to(casas[i], { borderColor: '#f2665c', duration: 0.05 }, t + 0.38);

    tl.to(
      casas[i],
      { scaleX: 1.05, scaleY: 0.94, duration: 0.07, yoyo: true, repeat: 1 },
      t + 0.38,
    );

    som('impacto_macio', t + 0.38, 0.55);
    som('risco', t + 0.5, 0.2);
  });

  const queixa = frase(palco, 'Mas o CRM chega|com o molde pronto.', {
    left: 80,
    top: 262,
    width: 920,
    fontSize: 84,
    color: '#fff',
    janela: true,
  });

  tl.to(abre.palavras, { yPercent: -150, duration: 0.4, stagger: 0.03, ease: 'power3.in' }, 3);
  tl.from(queixa.palavras, { yPercent: 115, duration: 0.6, stagger: 0.05, ease: 'expo.out' }, 3.45);

  // 3. A forma cede
  tl.to(
    queixa.palavras,
    { yPercent: -150, duration: 0.35, stagger: 0.025, ease: 'power3.in' },
    7.3,
  );

  const claro = criar(palco, {
    classe: 'camada',
    background: '#f4f6fa',
    clipPath: 'circle(0% at 50% 56%)',
  });

  palco.insertBefore(claro, casas[0]);
  tl.to(claro, { clipPath: 'circle(120% at 50% 56%)', duration: 0.75, ease: 'expo.inOut' }, 8.05);
  tl.set(fundo, { autoAlpha: 0 }, 9);
  som('subida', 7.7, 0.35);
  som('sopro_longo', 8.1, 0.6);

  ETAPAS.forEach((etapa, i) => {
    const t = 8.5 + i * 0.12;
    const alvo = TOPO + i * PASSO;

    tl.to(
      casas[i],
      {
        left: 540 - etapa.largura / 2 - 14,
        top: alvo - 14,
        width: etapa.largura + 28,
        height: ALTURA + 28,
        borderRadius: 46,
        borderColor: '#2d5bff',
        duration: 0.6,
        ease: 'back.out(1.6)',
      },
      t,
    );

    tl.to(
      pecasDoProcesso[i],
      { y: alvo, rotation: 0, duration: 0.5, ease: 'back.out(1.8)' },
      t + 0.1,
    );

    tl.to(pecasDoProcesso[i], { background: '#2d5bff', color: '#fff', duration: 0.18 }, t + 0.32);
    tl.to(casas[i], { opacity: 0, duration: 0.25 }, t + 0.7);
    som('soltar', t + 0.32, 0.5);
  });

  const virada = frase(palco, 'No Matiz, a etapa|nasce do *seu* processo.', {
    left: 80,
    top: 262,
    width: 920,
    fontSize: 82,
    janela: true,
  });

  tl.from(
    virada.palavras,
    { yPercent: 115, duration: 0.65, stagger: 0.05, ease: 'expo.out' },
    8.75,
  );

  // Trocar a ordem também é do dono do processo
  const y = (casa) => TOPO + casa * PASSO;

  tl.to(pecasDoProcesso[1], { y: y(2), duration: 0.55, ease: 'power4.inOut' }, 10.7);
  tl.to(pecasDoProcesso[2], { y: y(1), duration: 0.55, ease: 'power4.inOut' }, 10.7);

  tl.to(
    pecasDoProcesso[1],
    { x: 120, duration: 0.27, yoyo: true, repeat: 1, ease: 'sine.inOut' },
    10.7,
  );

  som('arrastar', 10.7, 0.45);
  som('soltar', 11.2, 0.4);

  // 4. As etapas viram a marca: três barras e o ponto
  const lado = 400;
  const escala = lado / 56;
  const x0 = 540 - lado / 2;
  const y0 = 640;
  const barras = [
    { x: 14, y: 15, h: 34 },
    { x: 27.25, y: 23, h: 26 },
    { x: 40.5, y: 30, h: 19 },
  ].map((b) => ({
    left: x0 + (b.x - 4) * escala,
    y: y0 + (b.y - 4) * escala,
    width: 9.5 * escala,
    height: b.h * escala,
  }));
  const caixa = criar(palco, {
    classe: 'abs',
    left: x0,
    top: y0,
    width: lado,
    height: lado,
    borderRadius: 16 * escala,
    background: '#0f1b33',
  });

  palco.insertBefore(caixa, pecasDoProcesso[0]);
  tl.set(caixa, { scale: 0 }, 0);

  tl.to(
    virada.palavras,
    { yPercent: -150, duration: 0.35, stagger: 0.02, ease: 'power3.in' },
    12.2,
  );

  tl.to(pecasDoProcesso, { fontSize: 0, duration: 0.2, ease: 'power2.in' }, 12.35);

  [0, 2, 1].forEach((indice, i) => {
    tl.to(
      pecasDoProcesso[indice],
      {
        ...barras[i],
        borderRadius: 4.75 * escala,
        background: '#fff',
        duration: 0.75,
        ease: 'expo.inOut',
      },
      12.45 + i * 0.05,
    );
  });

  const ponto = 10 * escala;

  tl.to(
    pecasDoProcesso[3],
    {
      left: x0 + 36.25 * escala,
      y: y0 - 330,
      width: ponto,
      height: ponto,
      borderRadius: ponto,
      duration: 0.6,
      ease: 'expo.inOut',
    },
    12.45,
  );

  tl.to(caixa, { scale: 1, duration: 0.6, ease: 'expo.out' }, 12.75);
  tl.to(pecasDoProcesso[3], { y: y0 + 11.25 * escala, duration: 0.42, ease: 'bounce.out' }, 13.2);
  som('sopro_curto', 12.45, 0.5);
  som('plim', 13.36, 0.6);

  const nome = criar(palco, {
    classe: 'abs',
    html: pecas.palavra({ altura: 150 }),
    left: 0,
    width: 1080,
    top: 1100,
    textAlign: 'center',
    clipPath: 'inset(0 0 0 0)',
  });

  tl.from(nome.firstChild, { yPercent: 105, duration: 0.7, ease: 'expo.out' }, 13.5);

  const fim = frase(palco, 'O CRM que se adapta|a você.', {
    left: 90,
    top: 1310,
    width: 900,
    fontSize: 62,
    textAlign: 'center',
    fontWeight: 500,
  });

  tl.from(
    fim.palavras,
    { opacity: 0, y: 24, duration: 0.5, stagger: 0.05, ease: 'power3.out' },
    13.95,
  );

  return config.dur;
}
