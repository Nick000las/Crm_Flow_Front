/**
 * @file Reel "O previsto e o que aconteceu": o palpite vira uma barra tracejada que ninguém mexe; o
 * mês sobe ao lado dela. As duas encolhem até virar as barras de novembro no gráfico real.
 */
const VOZ = { voz: 'pf_dora', velocidade: 1 };
const PREVISTO = 209281;
const REALIZADO = 200910;

export const config = {
  dur: 30,
  tomadas: ['e2-acerto'],
  trilha: {
    estilo: 'piano_intimo',
    bpm: 72,
    semente: 9,
    volume: 0.7,
    secoes: [
      { ate: 6, energia: 0.35 },
      { ate: 9, energia: 0.6 },
      { ate: 11.5, energia: 0.3 },
      { ate: 21, energia: 0.75 },
      { ate: 30, energia: 0.5 },
    ],
  },
  narracao: [
    { id: 'dizia', texto: 'Em novembro, a previsão dizia um número.', ...VOZ },
    { id: 'guardou', texto: 'Ele ficou guardado. Ninguém mexeu depois.', ...VOZ },
    { id: 'mes', texto: 'Aí, o mês aconteceu.', ...VOZ },
    { id: 'acerto', texto: 'Vendeu noventa e seis por cento do previsto.', ...VOZ },
    { id: 'julho', texto: 'Em julho, tinham sido setenta e um.', ...VOZ },
    { id: 'compara', texto: 'O Matiz compara os dois, mês a mês e por responsável.', ...VOZ },
    { id: 'cobrar', texto: 'Não é para cobrar. É para a próxima chegar mais perto.', ...VOZ },
  ],
};

const TINTA = '#0f1b33';
const TURQUESA = '#12a594';
const AZUL_DA_TELA = '#1f57f7';
const VERDE_DA_TELA = '#117c67';
const BASE = 1350;
const ALTURA = 730;
const alturaDe = (valor) => (ALTURA * valor) / PREVISTO;
const reais = (valor) => `R$ ${Math.round(valor).toLocaleString('pt-BR')}`;

export function montar({ palco, tl, pecas, som, falar, aoQuadro }) {
  const { criar, frase } = pecas;

  palco.style.background = '#f4f6fa';

  const titulo = (texto, t, { ate, ...estilo } = {}) => {
    const { el, palavras } = frase(palco, texto, {
      ...{ left: 90, top: 250, width: 930, fontSize: 128, janela: true, zIndex: 6 },
      ...{ '--destaque': TURQUESA, ...estilo },
    });

    if (t) {
      tl.set(el, { autoAlpha: 0 }, 0);
      tl.set(el, { autoAlpha: 1 }, t);
      tl.from(palavras, { yPercent: 115, duration: 0.6, stagger: 0.06, ease: 'expo.out' }, t);
    }

    if (ate) {
      tl.set(el, { autoAlpha: 0 }, ate);
    }

    return el;
  };

  /** Barra do gráfico desenhado; `cor` cheia ou só o contorno tracejado. */
  const barra = ({ left, width, valor, cor, z = 4 }) => {
    const h = alturaDe(valor);

    return criar(palco, {
      ...{ classe: 'abs', left, top: BASE - h, width, height: h, zIndex: z },
      ...{ background: cor, borderRadius: 14, overflow: 'hidden' },
    });
  };
  const tracejada = (el, id) => {
    const caixa = criar(el, { classe: 'camada' });

    caixa.innerHTML = `<svg width="100%" height="100%" style="overflow:visible"><defs><mask id="${id}"><rect class="abre" x="0" y="0" width="100%" height="100%" fill="#fff"/></mask></defs><rect x="5" y="5" width="calc(100% - 10px)" height="calc(100% - 10px)" rx="10" fill="none" stroke="${TINTA}" stroke-width="7" stroke-dasharray="26 18" mask="url(#${id})"/></svg>`;

    return caixa;
  };

  // 1. O palpite: a barra ocupa a tela, tracejada
  const fimDizia = falar('dizia', 0.25);
  const previsto = barra({ left: 90, width: 900, valor: PREVISTO, cor: '#2d5bff14' });
  const contorno = tracejada(previsto, 'mascara-previsto');
  const cheio = criar(previsto, { classe: 'camada', background: AZUL_DA_TELA });
  const numero = criar(previsto, {
    ...{ classe: 'abs titulo txt', html: reais(PREVISTO), left: 48, top: 44, color: TINTA },
    ...{ fontSize: 152, whiteSpace: 'nowrap', transformOrigin: '0 0', letterSpacing: '-0.045em' },
  });
  const nome = criar(previsto, {
    ...{ classe: 'abs txt', html: 'previsto', left: 52, bottom: 40, color: TINTA },
    ...{ font: "600 60px 'Plus Jakarta Sans'", letterSpacing: '-0.02em' },
  });

  tl.set(cheio, { opacity: 0 }, 0);

  tl.fromTo(
    previsto,
    { clipPath: 'inset(38% 0 0 0)' },
    { clipPath: 'inset(-2% 0 0 0)', duration: 1.1, ease: 'expo.out' },
    0,
  );

  tl.fromTo(numero, { y: 290 }, { y: 0, duration: 1.1, ease: 'expo.out' }, 0);
  som('sopro_longo', 0, 0.35);

  const ficticio = criar(palco, {
    ...{ classe: 'abs txt', html: 'Dados fictícios', left: 92, top: 206, color: '#3b4a63' },
    ...{ font: "500 32px 'Inter'", zIndex: 6 },
  });

  const guarda = fimDizia + 0.3;

  titulo('Em novembro,|a previsão era:', 0, { ate: guarda, fontSize: 120 });

  // 2. Guardado: uma linha trava a altura
  const fimGuardou = falar('guardou', guarda + 0.1);
  const linha = criar(palco, {
    ...{ classe: 'abs', left: 0, top: BASE - ALTURA - 4, width: 1080, height: 8, zIndex: 5 },
    ...{ background: TINTA, transformOrigin: '0 50%' },
  });

  titulo('Ficou|guardado.', guarda, { ate: fimGuardou + 0.25 });
  tl.set(linha, { scaleX: 0 }, 0);
  tl.to(linha, { scaleX: 1, duration: 0.55, ease: 'expo.inOut' }, guarda + 0.35);
  som('risco', guarda + 0.4, 0.45);

  const data = criar(previsto, {
    ...{ classe: 'abs txt', html: 'salvo na primeira segunda-feira', left: 52, top: 250 },
    ...{ font: "500 46px 'Inter'", color: '#3b4a63', whiteSpace: 'nowrap' },
  });

  tl.set(data, { autoAlpha: 0 }, 0);
  tl.fromTo(data, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3 }, guarda + 0.8);

  // 3. O mês acontece: a barra cheia sobe até quase encostar na linha
  const mes = fimGuardou + 0.25;
  const fimMes = falar('mes', mes + 0.15);

  titulo('Aí o mês|aconteceu.', mes, { ate: fimMes + 1.35 });
  tl.to(data, { autoAlpha: 0, duration: 0.15 }, mes);
  tl.to(previsto, { width: 435, duration: 0.7, ease: 'expo.inOut' }, mes);
  tl.to(numero, { scale: 0.475, x: -14, duration: 0.7, ease: 'expo.inOut' }, mes);
  som('arrastar', mes + 0.1, 0.35);

  const feito = barra({ left: 555, width: 435, valor: REALIZADO, cor: TURQUESA });
  const contagem = criar(feito, {
    ...{ classe: 'abs titulo txt', left: 34, top: 34, color: '#fff', fontSize: 72 },
    ...{ whiteSpace: 'nowrap', letterSpacing: '-0.045em', fontVariantNumeric: 'tabular-nums' },
  });
  const nomeFeito = criar(feito, {
    ...{ classe: 'abs txt', html: 'realizado', left: 36, bottom: 40, color: '#fff' },
    ...{ font: "600 60px 'Plus Jakarta Sans'", letterSpacing: '-0.02em' },
  });
  const vendido = { v: 0 };
  const sobe = mes + 0.55;
  const chegou = fimMes + 1.1;

  tl.set(feito, { autoAlpha: 0 }, 0);
  tl.set(feito, { autoAlpha: 1 }, sobe);

  tl.to(
    vendido,
    { v: REALIZADO * 0.62, duration: (chegou - sobe) * 0.45, ease: 'power2.out' },
    sobe,
  );

  tl.to(
    vendido,
    { v: REALIZADO, duration: (chegou - sobe) * 0.55, ease: 'power3.inOut' },
    sobe + (chegou - sobe) * 0.45,
  );

  som('subida', chegou - 1.2, 0.35);
  som('impacto_macio', chegou, 0.6);

  // 4. O acerto
  const acerto = fimMes + 1.35;
  const fimAcerto = falar('acerto', acerto + 0.05);

  titulo('*96%*', acerto, { ate: fimAcerto + 0.4, top: 246, left: 80, fontSize: 286 });

  titulo('do|previsto.', acerto + 0.15, {
    ...{ ate: fimAcerto + 0.4, left: 700, top: 336, width: 340, fontSize: 72 },
  });

  // 5. As duas barras viram novembro no gráfico de verdade
  const vira = fimAcerto + 0.4;
  const visor = { x: 140, y: 560, lado: 800 };
  const foco = { x: 150, y: 531, w: 300, h: 300 };
  const zoom = visor.lado / foco.w;
  const tela = pecas.tela(palco, 'e2-acerto', {
    ...{ moldura: 'solta', largura: visor.lado, altura: visor.lado, x: visor.x, y: visor.y, z: 3 },
    cursor: false,
  });

  tela.camera(0, 0, foco, { folga: 1 });
  tl.set(tela.el, { autoAlpha: 0 }, 0);
  tl.fromTo(tela.el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.45, ease: 'none' }, vira + 0.2);

  const pousar = (el, marca, cor) => {
    const { x, y, w, h } = tela.marca(marca);

    tl.to(
      el,
      {
        ...{ left: visor.x + (x + 2.6 - foco.x) * zoom, top: visor.y + (y + 2.6 - foco.y) * zoom },
        ...{ width: (w - 5.2) * zoom, height: (h - 5.2) * zoom, borderRadius: 0, duration: 0.8 },
        ...{ backgroundColor: cor, ease: 'expo.inOut' },
      },
      vira,
    );

    tl.to(el, { autoAlpha: 0, duration: 0.15 }, vira + 0.85);
  };

  // Enquanto a barra sobe, a altura é do contador; depois, da viagem até o gráfico.
  aoQuadro((t) => {
    contagem.textContent = reais(vendido.v);

    if (t <= vira) {
      const h = alturaDe(vendido.v);

      feito.style.height = `${h}px`;
      feito.style.top = `${BASE - h}px`;
      contagem.style.opacity = h > 130 ? 1 : 0;
      nomeFeito.style.opacity = h > 300 ? 1 : 0;
    }
  });

  tl.to([numero, nome, contagem, nomeFeito], { autoAlpha: 0, duration: 0.2 }, vira);
  tl.to(contorno, { opacity: 0, duration: 0.3 }, vira + 0.2);
  tl.to(cheio, { opacity: 1, duration: 0.4 }, vira + 0.15);
  tl.to(linha, { autoAlpha: 0, duration: 0.2 }, vira);
  pousar(previsto, 'previsto-4', AZUL_DA_TELA);
  pousar(feito, 'realizado-4', VERDE_DA_TELA);
  som('sopro_longo', vira + 0.1, 0.45);

  const julho = vira + 0.55;
  const fimJulho = falar('julho', julho);
  const alvo = tela.contorno(
    { x: 156, y: 531, w: 44, h: 275 },
    { cor: TINTA, espessura: 2, folga: 0, raio: 6 },
  );

  titulo('Em julho,|foram *71%.*', vira + 0.35, { ate: fimJulho + 0.25, fontSize: 112 });
  tl.set(alvo, { autoAlpha: 0 }, 0);
  tl.fromTo(alvo, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.25 }, julho + 0.5);
  som('pop', julho + 0.5, 0.35);

  // 6. Mês a mês e por responsável
  const abre = fimJulho + 0.25;
  const fimCompara = falar('compara', abre + 0.1);
  const mesa = pecas.tela(palco, 'e2-acerto', {
    ...{ moldura: 'solta', largura: 960, altura: 640, x: 60, y: 640, z: 5 },
  });

  titulo('Mês a mês.|Por responsável.', abre, { ate: fimCompara + 0.3, fontSize: 112 });
  mesa.camera(0, 0, { x: 11, y: 835, w: 450, h: 300 }, { folga: 1 });
  tl.set(mesa.el, { autoAlpha: 0, y: 1300 }, 0);
  tl.set(mesa.el, { autoAlpha: 1 }, abre);
  tl.to(mesa.el, { y: 0, duration: 0.7, ease: 'expo.inOut' }, abre);
  tl.to(tela.el, { y: -1500, duration: 0.7, ease: 'expo.inOut' }, abre);
  som('sopro_curto', abre + 0.15, 0.4);

  const abriu = mesa.tocar(abre + 0.7, { de: 'antes', ate: 'abriu', velocidade: 1.25 });

  mesa.camera(
    abriu - 0.9,
    0.7,
    { x: 11, y: 926, w: 450, h: 300 },
    { folga: 1, ease: 'expo.inOut' },
  );

  // 7. O próximo palpite
  const fecho = fimCompara + 0.3;
  const fimCobrar = falar('cobrar', fecho + 0.25);
  const pergunta = fimCobrar + 0.2;
  const nova = barra({ left: 90, width: 900, valor: PREVISTO, cor: '#12a5941f', z: 2 });

  tl.to(mesa.el, { y: 1300, duration: 0.6, ease: 'expo.inOut' }, fecho - 0.1);
  tl.to(ficticio, { autoAlpha: 0, duration: 0.2 }, fecho);
  tracejada(nova, 'mascara-nova');
  tl.set(nova, { autoAlpha: 0 }, 0);
  tl.set(nova, { autoAlpha: 1 }, fecho + 0.2);

  tl.fromTo(
    nova,
    { clipPath: 'inset(100% 0 0 0)' },
    { clipPath: 'inset(-2% 0 0 0)', duration: fimCobrar - fecho, ease: 'power2.inOut' },
    fecho + 0.2,
  );

  titulo('Não é para|cobrar.', fecho + 0.1, { ate: pergunta });
  titulo('E este mês,|quanto vai dar?', pergunta, { fontSize: 120 });
  som('plim', pergunta, 0.4);

  const marca = criar(nova, {
    ...{ classe: 'abs', left: 240, top: 310, html: pecas.palavra({ altura: 130 }) },
  });

  tl.set(marca, { autoAlpha: 0 }, 0);

  tl.fromTo(
    marca,
    { autoAlpha: 0, y: 40 },
    { autoAlpha: 1, y: 0, duration: 0.6, ease: 'expo.out' },
    pergunta + 0.3,
  );

  const legenda = pecas.legenda(palco, { top: 1392, porBloco: 6 });

  legenda.style.fontSize = '46px';

  legenda.querySelectorAll('span').forEach((el) => {
    Object.assign(el.style, { background: 'none', color: '#3b4a63' });
  });

  return pergunta + 2.8;
}
