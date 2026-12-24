/**
 * @file Reel "Segunda, oito da manhã": o mesmo dia contado duas vezes. O relógio enche a tela e
 * atua: os minutos passam sem resposta, o dia volta atrás e recomeça. O ponto da marca é o sol.
 */
const VOZ = { voz: 'cadu', velocidade: 0.98 };

export const config = {
  dur: 46,
  tomadas: ['e1-05-inicio', 'e1-05-historico', 'e1-05-previsao'],
  trilha: {
    estilo: 'lofi_manha',
    bpm: 80,
    semente: 5,
    volume: 0.7,
    secoes: [
      { ate: 20.5, energia: 0.35 },
      { ate: 23.6, energia: 0.2 },
      { ate: 25, corte: true },
      { ate: 43, energia: 0.75 },
      { ate: 50, energia: 0.5 },
    ],
  },
  narracao: [
    { id: 'a1', texto: 'Segunda, oito e sete.', ...VOZ },
    { id: 'a2', texto: 'O Marcos abre a planilha, o WhatsApp e o caderno. Nessa ordem.', ...VOZ },
    { id: 'b1', texto: 'Dez e quarenta. Ele pergunta quem falou com a Luciana.', ...VOZ },
    { id: 'b2', texto: 'Ninguém respondeu.', ...VOZ },
    { id: 'c1', texto: 'Três e quinze. O sócio quer saber quanto entra este mês.', ...VOZ },
    { id: 'c2', texto: 'Ele chuta.', ...VOZ, velocidade: 0.8 },
    { id: 'd1', texto: 'Seis da tarde. As perguntas vão para casa com ele.', ...VOZ },
    { id: 'e1', texto: 'De novo. Segunda, oito e sete.', ...VOZ },
    { id: 'e2', texto: 'Ele abre o Matiz e vê o que atrasou e quem está esfriando.', ...VOZ },
    { id: 'f1', texto: 'Dez e quarenta. A Luciana? Está com a Camila, já em negociação.', ...VOZ },
    { id: 'g1', texto: 'Três e quinze. O sócio pergunta. Ele abre a previsão.', ...VOZ },
    { id: 'h1', texto: 'Seis da tarde.', ...VOZ },
    { id: 'h2', texto: 'Hoje, as perguntas ficaram no escritório.', ...VOZ },
  ],
};

const TINTA = '#0f1b33';
const NEVOA = '#f4f6fa';
const SOL = '#f2665c';
const CORPO = 580;
const LINHA = 510;
const TOPO = 236;
const HORAS = ['8h', '10h', '15h', '18h'];
const MINUTOS = ['07', '40', '41', '43', '46', '52', '15', '00'];
/** Onde fica a tela do sistema no segundo dia: ela é o horizonte em que o sol se põe. */
const HORIZONTE = 700;

export function montar(ctx) {
  const { palco, tl, pecas, som, aoQuadro, vozes } = ctx;
  const { criar, frase } = pecas;
  const falar = (id, t) => ctx.falar(id, t);
  /** Instante em que a palavra `n` da fala começa. */
  const palavra = (id, t, n) => t + vozes[id].palavras[n].ini;

  palco.style.background = TINTA;

  const claro = criar(palco, { classe: 'camada', background: NEVOA });

  tl.set(claro, { clipPath: 'circle(0% at 0% 60%)' }, 0);

  // O sol anda com a hora: nasce à esquerda e se põe à direita
  const sol = criar(palco, {
    classe: 'abs',
    left: -150,
    top: -150,
    width: 300,
    height: 300,
    borderRadius: '50%',
    background: SOL,
  });
  const dia = { hora: 7.6, base: 1240, altura: 860, escala: 1 };

  aoQuadro(() => {
    const p = (dia.hora - 7.2) / (18.8 - 7.2);
    const x = -40 + p * 1160;
    const y = dia.base - Math.sin(Math.PI * p) * dia.altura;

    sol.style.transform = `translate(${x}px, ${y}px) scale(${dia.escala})`;
  });

  // O relógio: a hora em cima, o minuto embaixo, cada um em sua fita
  const relogio = criar(palco, {
    classe: 'abs',
    left: 56,
    top: TOPO,
    width: 1024,
    height: LINHA * 2,
    transformOrigin: '0 0',
    color: '#fff',
    zIndex: 2,
  });
  const fitaDe = (topo, valores) => {
    const janela = criar(relogio, {
      classe: 'abs',
      left: 0,
      top: topo,
      width: 1060,
      height: LINHA,
      overflow: 'hidden',
      font: `700 ${CORPO}px/${LINHA}px 'Plus Jakarta Sans'`,
      letterSpacing: '-0.05em',
      fontVariantNumeric: 'tabular-nums',
    });
    const fita = criar(janela, {});

    valores.forEach((valor) => criar(fita, { html: valor, height: LINHA }));

    return fita;
  };
  const horas = fitaDe(0, HORAS);
  const minutos = fitaDe(LINHA, MINUTOS);
  const acertar = (t, hora, minuto, { dur = 0.7, luz = Number.parseInt(hora, 10) } = {}) => {
    tl.to(horas, { y: -HORAS.indexOf(hora) * LINHA, duration: dur, ease: 'expo.inOut' }, t);

    tl.to(
      minutos,
      { y: -MINUTOS.indexOf(minuto) * LINHA, duration: dur, ease: 'expo.inOut' },
      t + 0.06,
    );

    tl.to(dia, { hora: luz + 0.4, duration: dur + 0.5, ease: 'power2.inOut' }, t);
    som('sopro_curto', t + dur * 0.25, 0.35);
    som('batida_madeira', t + dur * 0.72, 0.4);
  };

  /** Papel com uma palavra, que cai sobre o relógio. */
  const papel = (texto, { x, y, giro, corpo = 84, cor = '#fff', letra = TINTA }) =>
    criar(palco, {
      classe: 'abs txt',
      html: texto,
      left: x,
      top: y,
      padding: '26px 44px 30px',
      borderRadius: 30,
      background: cor,
      color: letra,
      font: `600 ${corpo}px/1.05 'Plus Jakarta Sans'`,
      letterSpacing: '-0.03em',
      whiteSpace: 'nowrap',
      boxShadow: '0 24px 60px rgb(8 14 28 / 45%)',
      rotate: `${giro}deg`,
      zIndex: 4,
    });
  const cair = (el, t, nome = 'papel') => {
    tl.from(
      el,
      { y: -420, autoAlpha: 0, rotation: 14, duration: 0.42, ease: 'power3.in' },
      t - 0.3,
    );

    som(nome, t, 0.5);
  };
  const tirar = (els, t) =>
    tl.to(els, { x: -1300, rotation: -12, duration: 0.45, stagger: 0.05, ease: 'power3.in' }, t);

  /** O relógio apaga para os papéis falarem, e acende na próxima hora. */
  const apagar = (t) => tl.to(relogio, { color: '#3b4a63', duration: 0.3 }, t);
  const acender = (t) => tl.to(relogio, { color: '#fff', duration: 0.3 }, t);

  // PRIMEIRO DIA
  tl.from(horas.parentNode, { x: -90, duration: 0.9, ease: 'expo.out' }, 0);
  tl.from(minutos.parentNode, { x: 90, duration: 0.9, ease: 'expo.out' }, 0);
  tl.to(dia, { hora: 8.4, duration: 3, ease: 'power1.out' }, 0);
  som('relogio', 0, 0.5);

  let t = falar('a1', 0.2) + 0.25;
  const a2 = t;

  t = falar('a2', a2) + 0.35;

  const manha = [
    papel('planilha', { x: 90, y: 760, giro: -5 }),
    papel('WhatsApp', { x: 420, y: 890, giro: 4 }),
    papel('caderno', { x: 170, y: 1040, giro: -3 }),
  ];

  [4, 6, 9].forEach((n, i) => cair(manha[i], palavra('a2', a2, n) + 0.1));
  apagar(palavra('a2', a2, 4) - 0.1);
  tirar(manha, t - 0.3);
  acender(t - 0.1);
  acertar(t - 0.15, '10h', '40');

  const b1 = t + 0.35;
  const pergunta = papel('Quem falou|com a Luciana?'.replace('|', '<br>'), {
    x: 240,
    y: 840,
    giro: 0,
    corpo: 96,
  });

  pergunta.style.borderRadius = '56px 56px 12px 56px';

  tl.from(
    pergunta,
    { scale: 0, transformOrigin: '100% 100%', duration: 0.4, ease: 'back.out(1.5)' },
    palavra('b1', b1, 3) + 0.1,
  );

  apagar(palavra('b1', b1, 3));
  som('mensagem_enviada', palavra('b1', b1, 3) + 0.1, 0.5);
  t = falar('b1', b1) + 0.1;

  // Os minutos passam e a resposta não vem
  ['41', '43', '46', '52'].forEach((minuto, i) => {
    tl.to(
      minutos,
      { y: -MINUTOS.indexOf(minuto) * LINHA, duration: 0.28, ease: 'power3.inOut' },
      t + i * 0.42,
    );

    som('batida_madeira', t + i * 0.42 + 0.14, 0.45);
  });

  t = falar('b2', t + 1.1) + 0.4;
  tirar([pergunta], t - 0.3);
  acender(t - 0.1);
  acertar(t - 0.15, '15h', '15');

  const c1 = t + 0.35;

  t = falar('c1', c1) + 0.1;

  const palpite = papel('180 mil?', { x: 210, y: 850, giro: -4, corpo: 150 });

  cair(palpite, t - 0.35, 'impacto_macio');
  apagar(t - 0.45);

  const chutes = ['240 mil?', '195 mil?', 'uns 200?'];
  const valores = [palpite.textContent, ...chutes];
  const quando = [0, t + 0.15, t + 0.45, t + 0.75];

  aoQuadro((agora) => {
    palpite.textContent = valores[quando.findLastIndex((q) => agora >= q)];
  });

  quando.slice(1).forEach((q) => som('tecla', q, 0.4));
  t = falar('c2', t + 0.25) + 0.55;
  tirar([palpite], t - 0.3);
  acender(t - 0.1);
  acertar(t - 0.15, '18h', '00');

  const d1 = t + 0.35;
  const sobras = [
    papel('Quem falou com a Luciana?', { x: 80, y: 800, giro: -3, corpo: 68 }),
    papel('Quanto entra este mês?', { x: 150, y: 950, giro: 3, corpo: 68 }),
    papel('O que atrasou?', { x: 110, y: 1100, giro: -4, corpo: 68 }),
  ];

  apagar(d1 + 0.95);
  sobras.forEach((el, i) => cair(el, d1 + 1.05 + i * 0.32));
  t = falar('d1', d1) + 0.5;

  // O DIA VOLTA ATRÁS
  const volta = t;

  acender(volta - 0.1);

  tl.to(sobras, { y: -1700, duration: 0.6, stagger: 0.06, ease: 'power3.in' }, volta - 0.2);
  tl.to(horas, { y: 0, duration: 1, ease: 'power4.inOut' }, volta);
  tl.to(minutos, { y: 0, duration: 1.1, ease: 'power4.inOut' }, volta);
  tl.to(dia, { hora: 8.2, duration: 1.1, ease: 'power3.inOut' }, volta);

  tl.to(
    claro,
    { clipPath: 'circle(150% at 0% 60%)', duration: 1, ease: 'expo.inOut' },
    volta + 0.45,
  );

  tl.to(relogio, { color: TINTA, duration: 0.25 }, volta + 0.85);
  som('subida', volta - 0.4, 0.35);
  som('sopro_longo', volta + 0.5, 0.5);

  // SEGUNDO DIA
  t = falar('e1', volta + 1.15) + 0.2;

  const painel = criar(palco, {
    classe: 'abs',
    left: 0,
    top: HORIZONTE,
    width: 1080,
    height: 1920 - HORIZONTE,
    borderRadius: '64px 64px 0 0',
    overflow: 'hidden',
    background: '#fff',
    boxShadow: '0 -30px 80px rgb(15 27 51 / 16%)',
    zIndex: 3,
  });

  tl.to(relogio, { scale: 0.42, y: 6, duration: 0.8, ease: 'expo.inOut' }, t - 0.25);
  tl.to(dia, { base: 760, altura: 400, escala: 0.62, duration: 0.8, ease: 'expo.inOut' }, t - 0.25);
  tl.from(painel, { y: 1300, duration: 0.8, ease: 'expo.inOut' }, t - 0.2);
  som('arrastar', t, 0.4);

  const telas = montarTelas(ctx, painel);
  const e2 = t + 0.15;

  t = falar('e2', e2) + 0.3;
  telas.inicio(e2);
  acertar(t - 0.15, '10h', '40');

  const f1 = t + 0.35;

  t = falar('f1', f1) + 1.3;
  telas.historico(f1 - 0.35, f1);
  acertar(t - 0.15, '15h', '15');

  const g1 = t + 0.35;

  t = falar('g1', g1) + 1.4;
  telas.previsao(g1 - 0.35);

  // FIM: o expediente acaba e o sol vira o ponto da marca
  acertar(t - 0.15, '18h', '00', { luz: 17.2 });
  tl.to(painel, { y: 1300, duration: 0.7, ease: 'expo.in' }, t - 0.3);
  tl.to(relogio, { scale: 1, y: 0, duration: 0.8, ease: 'expo.inOut' }, t);
  tl.to(dia, { base: 1240, altura: 860, escala: 1, duration: 0.9, ease: 'expo.inOut' }, t);
  t = falar('h1', t + 0.4) + 0.35;

  // A última frase já aparece como título: fica fora da legenda
  const primeiroDia = ctx.falas.findIndex(({ id }) => id === 'e2');
  const noAlto = ctx.falas.findIndex(({ id }) => id === 'h1');

  legendar(ctx, [...ctx.falas.slice(0, primeiroDia), ...ctx.falas.slice(noAlto)], {
    top: 1335,
    porBloco: 6,
  });

  // Com a tela aberta, a legenda fica ao lado da hora, acima do painel
  Object.assign(
    legendar(ctx, ctx.falas.slice(primeiroDia, noAlto), { top: 500, porBloco: 4 }).style,
    { left: '490px', right: '50px' },
  );

  const h2 = t;

  t = falar('h2', h2);

  const seca = frase(palco, 'Hoje, as perguntas|ficaram no escritório.', {
    left: 70,
    top: 1262,
    width: 960,
    fontSize: 90,
    color: TINTA,
    janela: true,
    zIndex: 5,
  });

  tl.from(
    seca.palavras,
    { yPercent: 115, duration: 0.55, stagger: 0.09, ease: 'expo.out' },
    h2 - 0.05,
  );

  const marca = criar(palco, {
    classe: 'abs',
    left: 70,
    top: 640,
    html: pecas.logotipo({ altura: 170, ponto: SOL }),
    zIndex: 5,
  });
  const ponto = marca.querySelector('.ponto');

  tl.set(marca, { autoAlpha: 0 }, 0);
  tl.set(ponto, { autoAlpha: 0 }, 0);
  tl.to(relogio, { x: -1200, duration: 0.6, ease: 'expo.in' }, t + 0.15);

  tl.fromTo(
    marca,
    { x: 700, autoAlpha: 0 },
    { x: 0, autoAlpha: 1, duration: 0.7, ease: 'expo.out' },
    t + 0.65,
  );

  // Centro do ponto dentro do logotipo de 170 px
  const alvo = {
    x: 70 + ((45.25 - 4) / 56) * 170,
    y: 640 + ((20.25 - 4) / 56) * 170,
  };
  const voo = { p: 0 };

  tl.to(voo, { p: 1, duration: 0.75, ease: 'expo.inOut' }, t + 0.55);

  aoQuadro(() => {
    if (voo.p > 0) {
      const [, x, y] = sol.style.transform.match(/translate\((.+?)px, (.+?)px\)/).map(Number);
      const escala = 1 + (((5 / 56) * 170) / 150 - 1) * voo.p;

      sol.style.zIndex = 6;
      sol.style.transform = `translate(${x + (alvo.x - x) * voo.p}px, ${y + (alvo.y - y) * voo.p}px) scale(${escala})`;
    } else {
      sol.style.zIndex = '';
    }
  });

  // A frase sobe para junto da marca
  tl.to(seca.el, { y: -350, duration: 0.8, ease: 'expo.inOut' }, t + 0.45);
  som('plim', t + 1.25, 0.5);

  return t + 2.6;
}

/**
 * As três telas dividem o painel e trocam na virada da hora. O assunto fica na parte de cima do
 * painel: a de baixo é da legenda.
 */
function montarTelas({ tl, pecas, vozes, som }, painel) {
  const nova = (nome, foco) => {
    const tela = pecas.tela(painel, nome, {
      moldura: 'crua',
      largura: 1080,
      altura: 1920 - HORIZONTE,
      x: 0,
      y: 0,
      foco,
      cursor: true,
    });

    if (nome !== 'e1-05-inicio') {
      tl.set(tela.el, { autoAlpha: 0 }, 0);
    }

    return tela;
  };
  const janela = (y, x = 0, w = 390) => ({ x, y, w, h: (w * (1920 - HORIZONTE)) / 1080 });
  const entrar = (tela, t) => {
    tl.set(tela.el, { autoAlpha: 1 }, t);
    tl.from(tela.el, { y: 1240, duration: 0.6, ease: 'expo.out' }, t);
  };
  const naTela = { folga: 1, ease: 'power3.inOut' };
  const inicio = nova('e1-05-inicio', janela(58));
  const historico = nova('e1-05-historico', janela(0));
  /** Contorno coral em volta da resposta, na medida da tela gravada. */
  const contornar = ({ x, y, w, h }, t) => {
    const traco = pecas.criar(historico.filme, {
      classe: 'abs',
      left: x - 3,
      top: y - 3,
      width: w + 6,
      height: h + 6,
      borderRadius: 11,
      border: `3px solid ${SOL}`,
      zIndex: 3,
    });

    tl.fromTo(
      traco,
      { autoAlpha: 0, scale: 1.18 },
      { autoAlpha: 1, scale: 1, duration: 0.35, ease: 'back.out(1.6)' },
      t - 0.05,
    );

    som('tecla', t, 0.4);
  };
  const previsao = nova('e1-05-previsao', janela(74));

  return {
    inicio(t) {
      const esfria = t + vozes.e2.palavras.at(-1).ini;

      inicio.camera(esfria - 0.55, 0.7, janela(inicio.marca('esfriando').y - 14), naTela);
    },
    historico(t, f1) {
      entrar(historico, t);
      historico.camera(t + 0.5, 4.5, janela(6, 8, 374), { folga: 1, ease: 'none' });
      contornar({ x: 25, y: 172, w: 166, h: 58 }, f1 + vozes.f1.palavras[7].ini);
      contornar({ x: 200, y: 103, w: 166, h: 59 }, f1 + vozes.f1.palavras[9].ini);
    },
    previsao(t) {
      entrar(previsao, t);
      previsao.camera(t + 1.1, 0.9, janela(322), naTela);
      previsao.camera(t + 3.3, 0.8, janela(426, 8, 270), naTela);
    },
  };
}

/** Legenda só das falas pedidas; devolve o elemento, para mudar de lugar. */
function legendar({ palco, falas, pecas }, quais, opcoes) {
  const todas = [...falas];

  falas.splice(0, falas.length, ...quais);

  const el = pecas.legenda(palco, opcoes);

  falas.splice(0, falas.length, ...todas);

  return el;
}
