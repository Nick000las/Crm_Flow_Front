/**
 * @file Reel "Três erros do funil": um quadro branco só, riscado à mão. A câmera passa de um erro a
 * outro, o apagador limpa o que não serve e, no fim, o quadro inteiro cabe na tela.
 */
export const config = {
  dur: 40,
  trilha: {
    estilo: 'bossa_eletronica',
    bpm: 74,
    semente: 16,
    volume: 0.75,
    secoes: [
      { ate: 1.5, energia: 0.4 },
      { ate: 3, energia: 0, corte: true },
      { ate: 9.4, energia: 0.45 },
      { ate: 14.1, energia: 0.6 },
      { ate: 23.4, energia: 0.65 },
      { ate: 33, energia: 0.55 },
      { ate: 40, energia: 0.9 },
    ],
  },
  narracao: [
    { id: 'abre', texto: 'Em andamento não é etapa. É esconderijo.' },
    {
      id: 'um',
      texto:
        'Ali cabe quem pediu preço ontem e quem sumiu em outubro. De fora, os dois parecem iguais.',
    },
    {
      id: 'troca',
      texto: 'Troque pelo que o cliente já fez: testou a amostra, respondeu à proposta.',
    },
    {
      id: 'dois',
      texto: 'Segundo: etapas gêmeas. Quer preço e pediu orçamento levam à mesma ação: orçar.',
    },
    { id: 'junta', texto: 'Se a próxima ação é a mesma, junte as duas.' },
    {
      id: 'tres',
      texto: 'Terceiro: etapa sem prazo. O negócio para ali, e ninguém percebe.',
    },
    {
      id: 'prazo',
      texto: 'Combine quantos dias ele pode ficar. Passou disso, alguém liga.',
    },
    { id: 'fim', texto: 'Abra o seu funil e procure os três.' },
    { id: 'salve', texto: 'E salve para a próxima revisão.' },
  ].map((fala) => ({ voz: 'pm_alex', velocidade: 1.02, ...fala })),
};

const TINTA = '#0f1b33';
const AZUL = '#2d5bff';
const CORAL = '#e5483d';
const BAIXO = 1250; // onde começa a segunda fileira de painéis
const simples = (texto) =>
  texto
    .normalize('NFD')
    .replaceAll(/[^a-z]/gi, '')
    .toLowerCase();

export function montar({ palco, tl, gsap, pecas, som, falar, vozes, falas, aoQuadro }) {
  const { criar } = pecas;

  palco.style.background = '#fff';

  // O quadro: 2 × 2 painéis de tela cheia, vistos por uma câmera.
  const mundo = criar(palco, {
    classe: 'abs',
    left: 0,
    top: 0,
    width: 2160,
    height: 3840,
    transformOrigin: '0 0',
  });

  mundo.innerHTML =
    '<svg width="2160" height="3840" viewBox="0 0 2160 3840" fill="none" stroke-linecap="round" stroke-linejoin="round" style="overflow:visible"><defs></defs></svg>';

  const svg = mundo.firstChild;
  const defs = svg.firstChild;
  const camera = { x: 575, y: 868, z: 1.24 };
  const filmar = (t, dur, alvo, ease = 'power3.inOut') =>
    tl.to(camera, { ...alvo, duration: dur, ease }, t);

  const no = (tag, atributos, pai = svg) => {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);

    for (const [chave, valor] of Object.entries(atributos)) {
      el.setAttribute(chave, valor);
    }

    pai.append(el);

    return el;
  };
  const grupo = (x = 0, y = 0) => {
    const fora = no('g', { transform: `translate(${x} ${y})` });

    return no('g', {}, fora);
  };

  // ---- mão, canetas e apagador
  const acaso = pecas.sorteio(16);
  const treme = (f) => (acaso() - 0.5) * 2 * f;
  const tracos = [];

  /** Liga os pontos com curva de mão: passa perto deles, nunca exatamente neles. */
  const curva = (pontos, tremor) => {
    const p = pontos.map(([x, y]) => [x + treme(tremor), y + treme(tremor)]);

    return p.slice(1).reduce(
      (d, [x, y], i) => {
        const [ax, ay] = p[i];
        const mx = (ax + x) / 2 + treme(tremor * 0.9);
        const my = (ay + y) / 2 + treme(tremor * 0.9);

        return `${d}Q${mx.toFixed(1)} ${my.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
      },
      `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`,
    );
  };

  /** Traço da caneta: aparece da ponta e leva a caneta junto. */
  const riscar = (
    d,
    t,
    dur,
    { cor = TINTA, espessura = 11, pai = svg, dx = 0, dy = 0, ferramenta = 'caneta' } = {},
  ) => {
    const path = no(
      'path',
      { d, stroke: cor, 'stroke-width': espessura, pathLength: 1, 'stroke-dasharray': '1 2' },
      pai,
    );
    const total = path.getTotalLength();
    const estado = { p: 0 };

    tl.to(estado, { p: 1, duration: dur, ease: 'sine.inOut' }, t);

    aoQuadro(() => {
      path.setAttribute('stroke-dashoffset', 1 - estado.p);
      path.style.visibility = estado.p > 0.001 ? 'visible' : 'hidden';
    });

    tracos.push({
      ini: t,
      fim: t + dur,
      cor,
      ferramenta,
      ponto: () => {
        const { x, y } = path.getPointAtLength(total * estado.p);

        return [x + dx, y + dy];
      },
    });

    return path;
  };

  /** Texto escrito: revela da esquerda para a direita, com a caneta na frente. */
  let recortes = 0;
  const escrever = (
    texto,
    x,
    y,
    tamanho,
    t,
    { cor = TINTA, pai = svg, dx = 0, dy = 0, meio } = {},
  ) => {
    const el = no(
      'text',
      {
        x,
        y,
        fill: cor,
        stroke: 'none',
        'font-family': 'Plus Jakarta Sans',
        'font-weight': 700,
        'font-size': tamanho,
        'letter-spacing': '-0.035em',
        'text-anchor': meio ? 'middle' : 'start',
      },
      pai,
    );

    el.textContent = texto;

    const largura = el.getComputedTextLength();
    const esquerda = meio ? x - largura / 2 : x;
    const dur = Math.max(0.25, texto.length * 0.04);
    const estado = { p: 0 };
    const recorte = no('clipPath', { id: `r${(recortes += 1)}` }, defs);
    const janela = no(
      'rect',
      { x: esquerda - 10, y: y - tamanho * 1.1, width: 0, height: tamanho * 1.5 },
      recorte,
    );

    el.setAttribute('clip-path', `url(#r${recortes})`);
    tl.to(estado, { p: 1, duration: dur, ease: 'none' }, t);
    aoQuadro(() => janela.setAttribute('width', estado.p * (largura + 24)));

    tracos.push({
      ini: t,
      fim: t + dur,
      cor,
      ferramenta: 'caneta',
      ponto: () => [
        esquerda + dx + largura * estado.p,
        y + dy - tamanho * (0.3 + 0.3 * Math.sin(estado.p * texto.length * 2.4)),
      ],
    });

    som('marcador', t, 0.4);

    return el;
  };

  const caixa = (x, y, l, a, sobra = 14) =>
    curva(
      [
        [x - sobra, y],
        [x + l, y],
        [x + l, y + a],
        [x, y + a],
        [x, y - sobra],
      ],
      6,
    );
  const circulo = (cx, cy, rx, ry = rx) => {
    const pontos = Array.from({ length: 11 }, (_, i) => {
      const a = -2 + (i / 10) * Math.PI * 2.16;

      return [
        cx + Math.cos(a) * rx * (1 + i * 0.008) + treme(rx * 0.02),
        cy + Math.sin(a) * ry * (1 + i * 0.008) + treme(ry * 0.02),
      ];
    });

    return pontos.reduce((d, [x, y], i) => {
      if (!i) {
        return `M${x} ${y}`;
      }

      const [ax, ay] = pontos[i - 1];
      const [bx, by] = pontos[i - 2] ?? [ax, ay];
      const [dx, dy] = pontos[i + 1] ?? [x, y];

      return `${d}C${ax + (x - bx) / 6} ${ay + (y - by) / 6} ${x - (dx - ax) / 6} ${y - (dy - ay) / 6} ${x} ${y}`;
    }, '');
  };

  const DIGITOS = {
    1: 'M116 282L146 256L146 344',
    2: 'M112 276C120 246 172 248 168 284C166 306 130 322 112 342L172 342',
    3: 'M114 264C136 240 176 258 160 286C156 294 144 297 134 297C160 296 178 318 162 336C146 354 118 346 110 332',
  };
  const numerar = (n, t, ox, oy) => {
    const g = grupo(ox, oy);
    const op = { pai: g, dx: ox, dy: oy, cor: AZUL, espessura: 13 };

    riscar(DIGITOS[n], t, 0.22, op);
    riscar(circulo(140, 300, 74), t + 0.26, 0.32, { ...op, espessura: 9 });
    som('marcador', t, 0.4);
  };

  /** Dois olhos que piscam; `sono` de 0 a 1 fecha as pálpebras. */
  const olhos = (x, y, t, { cor = TINTA, pai = svg, raio = 25, fase = 0 } = {}) => {
    const g = no('g', {}, pai);
    const bolas = [-1, 1].map((lado) =>
      no('ellipse', { cx: x + lado * raio * 1.25, cy: y, rx: raio * 0.62, ry: raio, fill: cor }, g),
    );
    const estado = { abre: 0, sono: 0 };

    tl.to(estado, { abre: 1, duration: 0.18, ease: 'back.out(2)' }, t);

    aoQuadro((agora) => {
      const ciclo = (agora + fase) % 2.6;
      const pisca = ciclo < 0.14 ? 0.12 : 1;

      bolas.forEach((bola) =>
        bola.setAttribute('ry', Math.max(0, raio * estado.abre * pisca * (1 - estado.sono * 0.84))),
      );

      g.style.visibility = estado.abre > 0.01 ? 'visible' : 'hidden';
    });

    return { g, estado };
  };

  // ---- falas
  const pausa = 0.42;
  const quando = (id, palavra, vez = 0) => {
    const fala = falas.find((f) => f.id === id);
    const achadas = vozes[id].palavras.filter((p) => simples(p.texto) === simples(palavra));

    if (!achadas[vez]) {
      throw new Error(`"${palavra}" não está na fala ${id}`);
    }

    return fala.t + achadas[vez].ini;
  };

  let t = falar('abre', 0.25);

  t = falar('um', t + 0.5);
  t = falar('troca', t + 0.55);

  const passa1 = t + 0.95;

  t = falar('dois', passa1 + 0.35);
  t = falar('junta', t + pausa);

  const passa2 = t + 0.6;

  t = falar('tres', passa2 + 0.35);
  t = falar('prazo', t + pausa);

  const abreQuadro = t + 0.6;

  t = falar('fim', abreQuadro + 0.3);

  const vaiFim = t + 0.35;

  // Legenda de rodapé, sem caixa: a palavra dita escurece. A última
  // fala fica de fora: ela é escrita no próprio quadro.
  const legenda = pecas.legenda(palco, { top: 1336, porBloco: 4, cor: TINTA });

  for (const caixaDaFala of legenda.children) {
    Object.assign(caixaDaFala.style, {
      background: 'rgb(255 255 255 / 94%)',
      color: '#7886a0',
      fontSize: '58px',
      fontWeight: 700,
    });
  }

  t = falar('salve', vaiFim + 0.25);

  const dur = Math.ceil((t + 1.9) * 30) / 30;

  // ---- 1. "Em andamento"
  escrever('Em andamento', 232, 336, 106, 0.02);

  const coluna = riscar(caixa(110, 430, 820, 700), 0.62, 0.8, { espessura: 12 });

  som('marcador', 0.62, 0.45);

  const esconde = quando('abre', 'esconderijo') - 0.55;
  const linhas = Array.from({ length: 9 }, (_, i) => [
    [i % 2 ? 880 : 160, 482 + i * 74],
    [i % 2 ? 160 : 880, 506 + i * 74],
  ]).flat();
  const escuro = riscar(curva(linhas, 7), esconde, 0.75, { espessura: 104 });

  som('marcador', esconde, 0.6);
  som('marcador', esconde + 0.35, 0.6);

  const noEscuro = grupo();
  const pares = [
    [230, 600, 0.72, 0.4],
    [230, 790, 0.84, 1.7],
    [640, 940, 0.96, 0.9],
    [400, 1010, 1.06, 2.2],
    [800, 690, 1.14, 1.2],
  ].map(([x, y, atraso, fase]) =>
    olhos(x, y, esconde + atraso, { cor: '#fff', pai: noEscuro, raio: 30, fase }),
  );

  som('pop', esconde + 0.72, 0.4);
  som('pop', esconde + 0.96, 0.35);
  filmar(quando('um', 'ali') - 0.3, 0.9, { x: 540, y: 960, z: 1 });
  numerar(1, quando('um', 'ali') + 0.25, 0, 0);

  const ontem = escrever('pediu preço ontem', 310, 620, 66, quando('um', 'pediu') - 0.1, {
    cor: '#fff',
    pai: noEscuro,
  });
  const sumiu = escrever('sumiu em outubro', 310, 810, 66, quando('um', 'sumiu') - 0.1, {
    cor: '#fff',
    pai: noEscuro,
  });

  // O quinto par sai da frente do primeiro nome.
  tl.to(pares[4].estado, { abre: 0, duration: 0.12 }, quando('um', 'pediu') - 0.3);

  tl.to([ontem, sumiu], { opacity: 0, duration: 0.35 }, quando('um', 'iguais') - 0.35);
  tl.to(pares[4].estado, { abre: 1, duration: 0.2 }, quando('um', 'iguais'));

  // Apaga e refaz com o que já aconteceu
  const apaga = quando('troca', 'troque') - 0.3;

  riscar(
    curva(
      [
        [20, 536],
        [1010, 540],
        [60, 720],
        [1010, 740],
        [60, 890],
        [1010, 950],
        [50, 1080],
        [1000, 1110],
      ],
      8,
    ),
    apaga,
    1.05,
    { cor: '#fff', espessura: 260, ferramenta: 'apagador' },
  );

  som('arrastar', apaga, 0.5);
  som('arrastar', apaga + 0.5, 0.4);
  tl.set([escuro, coluna], { opacity: 0 }, apaga + 1.1);
  pares.forEach(({ estado }) => tl.set(estado, { abre: 0 }, apaga + 0.8));

  const risca = apaga + 1.15;

  riscar(
    curva(
      [
        [222, 312],
        [560, 296],
        [912, 304],
      ],
      6,
    ),
    risca,
    0.25,
    { cor: CORAL, espessura: 14 },
  );

  som('risco', risca, 0.5);

  const etapa = (x, y, l, a, nome, tempo, ox = 0, oy = 0, rosto = true) => {
    const g = grupo(ox, oy);
    const op = { pai: g, dx: ox, dy: oy };

    riscar(caixa(x, y, l, a), tempo, 0.4, { ...op, espessura: 11 });

    const textos = nome
      .split('|')
      .map((parte, i) => escrever(parte, x + 36, y + 96 + i * 76, 64, tempo + 0.32 + i * 0.3, op));

    if (rosto) {
      riscar(caixa(x + 60, y + 290, l - 120, 220, 10), tempo + 0.85, 0.3, {
        ...op,
        cor: AZUL,
        espessura: 10,
      });

      olhos(x + l / 2, y + 390, tempo + 1.1, { pai: g, raio: 30, fase: x / 300 });
    }

    return { g, textos };
  };
  const entregue = Math.max(risca + 0.3, quando('troca', 'testou') - 0.35);

  etapa(110, 440, 395, 620, 'Testou a|amostra', entregue);

  etapa(
    545,
    440,
    395,
    620,
    'Respondeu|à proposta',
    Math.max(entregue + 1.2, quando('troca', 'respondeu') - 0.3),
  );

  // ---- 2. Etapas gêmeas
  filmar(passa1 - 0.25, 0.75, { x: 1620, y: 960 });
  som('sopro_longo', passa1 - 0.2, 0.35);
  numerar(2, passa1 + 0.35, 1080, 0);

  escrever('Etapas gêmeas', 232, 336, 100, quando('dois', 'etapas') - 0.15, {
    pai: grupo(1080, 0),
    dx: 1080,
  });

  // Mesmo sorteio nas duas: juntas, coincidem.
  const gemea = (x, nome, tempo) => {
    const g = grupo(1080 + x, 0);
    const op = { pai: g, dx: 1080 + x };

    riscar(
      'M-12 444Q200 436 396 441Q403 760 397 1062Q196 1068 1 1060Q-5 740 3 428',
      tempo,
      0.4,
      op,
    );

    const textos = nome
      .split('|')
      .map((parte, i) => escrever(parte, 34, 536 + i * 76, 64, tempo + 0.3 + i * 0.28, op));

    olhos(198, 730, tempo + 0.8, { pai: g, raio: 34, fase: 1 });
    riscar('M150 794Q198 836 246 792', tempo + 0.85, 0.16, { ...op, espessura: 10 });

    return { g, textos, op };
  };
  const esq = gemea(110, 'Quer|preço', quando('dois', 'quer') - 0.4);
  const dir = gemea(545, 'Pediu|orçamento', quando('dois', 'pediu') - 0.2);
  const liga = quando('dois', 'orcar') - 0.45;

  [esq, dir].forEach(({ op }, i) => {
    escrever('orçar', 198, 968, 88, liga + i * 0.42, { ...op, cor: AZUL, meio: true });
    riscar(circulo(198, 940, 142, 66), liga + i * 0.42 + 0.22, 0.2, { ...op, cor: AZUL });
  });

  const une = quando('junta', 'junte') - 0.15;

  tl.to(esq.g, { x: 217, duration: 0.55, ease: 'power4.in' }, une - 0.2);
  tl.to(dir.g, { x: -218, duration: 0.55, ease: 'power4.in' }, une - 0.2);
  tl.to(esq.g, { opacity: 0, duration: 0.06 }, une + 0.34);

  tl.to(
    [esq.g, dir.g],
    { scale: 1.06, transformOrigin: '50% 50%', duration: 0.1, yoyo: true, repeat: 1 },
    une + 0.35,
  );

  filmar(une + 0.3, 0.5, { y: 930, z: 1.07 }, 'expo.out');
  som('soltar', une + 0.35, 0.7);

  // ---- 3. Etapa sem prazo
  filmar(passa2 - 0.25, 0.8, { x: 1620, y: BAIXO + 960, z: 1 });
  som('sopro_longo', passa2 - 0.2, 0.35);
  numerar(3, passa2 + 0.35, 1080, BAIXO);

  const g3 = grupo(1080, BAIXO);
  const op3 = { pai: g3, dx: 1080, dy: BAIXO };

  escrever('Etapa sem prazo', 232, 336, 94, quando('tres', 'etapa') - 0.15, op3);

  const nasce = quando('tres', 'prazo') + 0.1;

  etapa(110, 440, 440, 690, 'Testou a|amostra', nasce, 1080, BAIXO, false);
  riscar(caixa(160, 720, 340, 250, 10), nasce + 0.85, 0.3, { ...op3, cor: AZUL, espessura: 10 });

  const dorme = olhos(330, 850, nasce + 1.1, { pai: g3, raio: 34 });
  const para = quando('tres', 'para');

  tl.to(dorme.estado, { sono: 1, duration: 0.9, ease: 'power1.in' }, para + 0.5);

  // Os dias, em palitos: três fileiras até doze
  const conta = Math.max(para, nasce + 1.4);

  for (let i = 0; i < 12; i += 1) {
    const linha = Math.floor(i / 5);
    const casa = i % 5;
    const y = 500 + linha * 170;
    const d =
      casa === 4
        ? `M610 ${y + 104}Q750 ${y + 60} 900 ${y + 12}`
        : `M${650 + casa * 68 + treme(5)} ${y + treme(7)}L${644 + casa * 68 + treme(6)} ${y + 118 + treme(7)}`;

    riscar(d, conta + i * 0.13, 0.09, { ...op3, espessura: 14, cor: i > 6 ? CORAL : TINTA });
    som('risco', conta + i * 0.13, 0.22);
  }

  // A teia no canto do cartão parado
  [
    'M500 722L420 812',
    'M500 722L396 744',
    'M500 722L488 832',
    'M432 736Q444 768 446 782Q470 780 491 794',
    'M404 744Q424 792 424 806Q462 804 489 826',
  ].forEach((d, i) =>
    riscar(d, conta + 1.75 + i * 0.09, 0.08, { ...op3, cor: '#7d8aa3', espessura: 5 }),
  );

  const combina = quando('prazo', 'dias') - 0.35;

  escrever('até 7 dias', 646, 1054, 64, combina, { ...op3, cor: AZUL });
  riscar(circulo(788, 1034, 166, 66), combina + 0.45, 0.3, { ...op3, cor: AZUL });
  som('marcador', combina + 0.45, 0.4);

  const acorda = quando('prazo', 'alguem') - 0.1;

  tl.to(dorme.estado, { sono: 0, duration: 0.15, ease: 'back.out(3)' }, acorda);
  escrever('ligar hoje', 330, 1072, 72, acorda, { ...op3, cor: CORAL, meio: true });
  som('pop', acorda, 0.5);

  // ---- 4. O quadro inteiro e a chamada
  filmar(abreQuadro - 0.2, 1, { x: 1080, y: 1660, z: 0.5 }, 'expo.inOut');
  som('sopro_longo', abreQuadro - 0.1, 0.5);

  const g4 = grupo(0, BAIXO);
  const op4 = { pai: g4, dx: 0, dy: BAIXO };

  filmar(vaiFim - 0.2, 0.85, { x: 540, y: BAIXO + 960, z: 1 }, 'expo.inOut');
  som('sopro_curto', vaiFim, 0.5);

  ['Salve para a', 'próxima', 'revisão', 'do seu funil.'].forEach((parte, i) =>
    escrever(parte, 80, 560 + i * 150, 142, abreQuadro + 0.35 + i * 0.42, {
      ...op4,
      cor: i === 1 || i === 2 ? AZUL : TINTA,
    }),
  );

  riscar('M768 590L768 850L830 792L892 850L892 590Z', vaiFim + 0.55, 0.4, {
    ...op4,
    espessura: 14,
  });

  som('marcador', vaiFim + 0.55, 0.4);

  const marca = no('foreignObject', { x: 80, y: 1200, width: 600, height: 120 }, g4);

  marca.innerHTML = pecas.logotipo({ altura: 96 });

  tl.from(marca, { opacity: 0, y: 30, duration: 0.5, ease: 'power3.out' }, vaiFim + 1);

  // ---- ferramentas sobre o quadro
  const caneta = no('g', {});

  caneta.innerHTML = `<g transform="rotate(-38)"><path d="M-9 14L0 0L9 14Z" class="ponta"/><rect x="-17" y="14" width="34" height="34" rx="6" fill="#d5dbe6"/><rect x="-27" y="46" width="54" height="270" rx="16" fill="#fff" stroke="${TINTA}" stroke-width="5"/><rect class="corpo" x="-27" y="230" width="54" height="86" rx="16"/></g>`;

  const apagador = no('g', {});

  apagador.innerHTML = `<rect x="-85" y="-130" width="170" height="260" rx="26" fill="${TINTA}" stroke="#fff" stroke-width="10"/><rect x="-85" y="-130" width="54" height="260" rx="22" fill="#c9d1de"/>`;
  tracos.sort((a, b) => a.ini - b.ini);

  const longe = (ponto) => [ponto[0] + 640, ponto[1] + 1040];
  const suave = gsap.parseEase('sine.inOut');

  aoQuadro((agora) => {
    const i = tracos.findLastIndex((x) => agora >= x.ini);
    const atual = tracos[Math.max(0, i)];
    const seguinte = tracos[i + 1];
    const ativo = agora <= atual.fim;
    let ponto = atual.ponto();
    let usada = atual;

    if (!ativo) {
      const folga = seguinte ? seguinte.ini - atual.fim : Infinity;
      const troca = seguinte && seguinte.ferramenta !== atual.ferramenta;
      const passou = agora - atual.fim;

      if (folga < 0.5 && !troca) {
        const alvo = seguinte.ponto();
        const p = suave(passou / folga);

        ponto = [0, 1].map(
          (e) => ponto[e] + (alvo[e] - ponto[e]) * p + (e ? 1 : 0.4) * 26 * Math.sin(p * Math.PI),
        );

        usada = p > 0.5 ? seguinte : atual;
      } else {
        // Sem o que escrever, a mão sai do quadro e volta para o próximo traço.
        const sai = suave(Math.min(1, passou / 0.32));
        const volta = seguinte ? suave(Math.max(0, 1 - (seguinte.ini - agora) / 0.24)) : 0;
        const base = volta > 0 ? seguinte.ponto() : ponto;
        const fora = volta > 0 ? 1 - volta : sai;
        const fim = longe(base);

        ponto = base.map((v, e) => v + (fim[e] - v) * fora);
        usada = volta > 0 ? seguinte : atual;

        if (fora > 0.985) {
          usada = null;
        }
      }
    }

    caneta.style.visibility = usada?.ferramenta === 'caneta' ? 'visible' : 'hidden';
    apagador.style.visibility = usada?.ferramenta === 'apagador' ? 'visible' : 'hidden';

    if (usada) {
      const alvo = usada.ferramenta === 'caneta' ? caneta : apagador;
      const cor = usada.cor === '#fff' ? TINTA : usada.cor;

      alvo.setAttribute('transform', `translate(${ponto[0]} ${ponto[1]})`);

      if (alvo === caneta) {
        caneta.querySelector('.ponta').setAttribute('fill', cor);
        caneta.querySelector('.corpo').setAttribute('fill', cor);
      }
    }

    mundo.style.transform = `translate(${540 - camera.x * camera.z}px, ${960 - camera.y * camera.z}px) scale(${camera.z})`;
  });

  return dur;
}
