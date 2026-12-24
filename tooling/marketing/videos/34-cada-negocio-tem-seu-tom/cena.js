/**
 * @file Manifesto "Cada negócio tem seu tom": um ponto atravessa o filme inteiro. A cada tipo de
 * negócio ele muda de cor e de papel; o resto do desenho é sempre a mesma tinta.
 */
import { caminhao, campainha, chave, rascunho } from './cenarios.js';

const VOZ = { voz: 'pf_dora', velocidade: 0.94 };

export const config = {
  dur: 42,
  tomadas: ['e6-34-dist', 'e6-34-agen', 'e6-34-tecn', 'e6-34-soft'],
  trilha: {
    estilo: 'ambiente_calmo',
    bpm: 64,
    semente: 34,
    volume: 0.75,
    secoes: [
      { ate: 6, energia: 0.3 },
      { ate: 24, energia: 0.5 },
      { ate: 30, energia: 0.35 },
      { ate: 42, energia: 0.8 },
    ],
  },
  narracao: [
    { id: 'cor', texto: 'Este ponto muda de cor.', ...VOZ },
    { id: 'firme', texto: 'O resto continua firme.', ...VOZ },
    { id: 'dist', texto: 'Na distribuidora, a venda espera a amostra chegar.', ...VOZ },
    { id: 'agen', texto: 'Na agência, espera a ideia amadurecer.', ...VOZ },
    { id: 'tecn', texto: 'Na assistência técnica, só existe preço depois da visita.', ...VOZ },
    { id: 'soft', texto: 'Na empresa de software, o cliente quer ver funcionando.', ...VOZ },
    {
      id: 'igual',
      texto: 'Quando o sistema é igual para todo mundo, alguém precisa se dobrar.',
      ...VOZ,
    },
    { id: 'prefere', texto: 'A gente prefere que seja o sistema.', ...VOZ },
    { id: 'tom', texto: 'Cada negócio tem o seu tom.', ...VOZ },
    { id: 'marca', texto: 'Matiz. Seu jeito de vender.', ...VOZ },
  ],
};

const TINTA = '#0f1b33';
const AZUL = '#2d5bff';
const NEVOA = '#f4f6fa';
const RAIO = 64;
const CENTRO = { x: 540, y: 740 };
const NEGOCIOS = [
  { id: 'dist', cor: '#12a594', fundo: '#e3f3f1', lugar: { x: 540, y: 800 }, r: 78 },
  { id: 'agen', cor: '#7a5af8', fundo: '#edeafc', lugar: { x: 540, y: 740 }, r: 96 },
  { id: 'tecn', cor: '#f5a623', fundo: '#fbf1de', lugar: { x: 540, y: 740 }, r: 72 },
  { id: 'soft', cor: '#f2665c', fundo: '#fbe9e7', lugar: { x: 540, y: 740 }, r: 96 },
];

export function montar({ palco, tl, pecas, som, falar, vozes, tomadas }) {
  const { criar, frase, sorteio } = pecas;
  const fundo = criar(palco, { classe: 'camada', background: NEVOA });
  const desenhos = criar(palco, { classe: 'camada' });
  const ponto = criar(palco, {
    classe: 'abs',
    left: 0,
    top: 0,
    width: RAIO * 2,
    height: RAIO * 2,
    borderRadius: '50%',
    background: AZUL,
    zIndex: 5,
  });
  const aqui = ({ x, y }) => ({ x: x - RAIO, y: y - RAIO });
  const levar = (lugar, r, em, duration = 0.7, extra = {}) =>
    tl.to(ponto, { ...aqui(lugar), scale: r / RAIO, duration, ease: 'expo.inOut', ...extra }, em);
  const tingir = (cor, claro, em) => {
    tl.to(ponto, { backgroundColor: cor, duration: 0.12 }, em + 0.1);
    tl.to(fundo, { backgroundColor: claro, duration: 0.6 }, em);
  };

  /** O verso aparece palavra por palavra, no instante em que é dito. */
  function verso(id, texto, em, { ate, top = 1130, cor = TINTA, ...estilo } = {}) {
    const fim = falar(id, em);
    const { el, palavras } = frase(palco, texto, {
      left: 90,
      top,
      width: 860,
      fontSize: 80,
      color: cor,
      lineHeight: 1.14,
      '--destaque': cor,
      ...estilo,
    });

    palavras.forEach((palavra, i) => {
      const dita = vozes[id].palavras[Math.min(i, vozes[id].palavras.length - 1)];

      tl.from(
        palavra,
        { opacity: 0, y: 26, duration: 0.45, ease: 'power3.out' },
        em + dita.ini - 0.08,
      );
    });

    if (ate !== null) {
      tl.to(el, { opacity: 0, y: -24, duration: 0.3, ease: 'power2.in' }, ate ?? fim + 0.6);
    }

    return fim;
  }

  const desenhar = (alvo, em, duration = 0.8) =>
    tl.to(
      alvo.tracos,
      { attr: { 'stroke-dashoffset': 0 }, duration, stagger: 0.12, ease: 'power2.inOut' },
      em,
    );
  const apagar = (alvo, em) => tl.to(alvo.el, { opacity: 0, duration: 0.3, ease: 'power2.in' }, em);

  // 1. O ponto muda; as barras ficam
  const escala = RAIO / 5;
  const simboloEm = { x: 540 + 13.25 * escala, y: 560 };
  const barras = [
    { x: 14, y: 15, h: 34 },
    { x: 27.25, y: 23, h: 26 },
    { x: 40.5, y: 30, h: 19 },
  ].map((barra) =>
    criar(palco, {
      classe: 'abs',
      left: simboloEm.x + (barra.x - 45.25) * escala,
      top: simboloEm.y + (barra.y - 20.25) * escala,
      width: 9.5 * escala,
      height: barra.h * escala,
      borderRadius: 4.75 * escala,
      background: TINTA,
      transformOrigin: '50% 100%',
    }),
  );
  const erguer = (em) =>
    tl.fromTo(
      barras,
      { scaleY: 0, autoAlpha: 1 },
      { scaleY: 1, duration: 0.7, stagger: 0.09, ease: 'expo.out', immediateRender: false },
      em,
    );

  tl.set(barras, { scaleY: 0 }, 0);
  tl.set(ponto, { ...aqui(CENTRO), scale: 0.4 }, 0);
  tl.to(ponto, { scale: 2.6, duration: 0.7, ease: 'expo.out' }, 0);

  let fim = verso('cor', 'Este ponto|muda de cor.', 0.25, { fontSize: 112, top: 1090 });

  ['#12a594', '#f5a623', '#7a5af8', '#f2665c', AZUL].forEach((cor, i) => {
    const em = 0.75 + i * 0.32;

    tl.to(ponto, { backgroundColor: cor, duration: 0.14 }, em);
    tl.to(ponto, { scale: 2.8, duration: 0.09, yoyo: true, repeat: 1 }, em);
    som('pop', em, 0.28);
  });

  let em = Math.max(fim + 0.75, 2.6);

  levar(simboloEm, RAIO, em - 0.45);
  erguer(em - 0.1);
  som('sopro_curto', em - 0.45, 0.3);
  som('impacto_macio', em + 0.25, 0.4);
  fim = verso('firme', 'O resto|continua firme.', em, { fontSize: 112, top: 1090 });
  em = fim + 0.95;
  tl.to(barras, { scaleY: 0, duration: 0.4, stagger: 0.04, ease: 'power3.in' }, em - 0.4);

  // 2. Quatro negócios
  const versos = {
    dist: 'Na distribuidora,|a venda espera a amostra chegar.',
    agen: 'Na agência,|espera a ideia amadurecer.',
    tecn: 'Na assistência técnica,|só existe preço depois da visita.',
    soft: 'Na empresa de software,|o cliente quer ver funcionando.',
  };
  const cenas = {
    dist(em0, saida, { lugar, r }) {
      const alvo = caminhao(desenhos, criar, { ...lugar, r });

      desenhar(alvo, em0 + 0.15);

      tl.from(
        alvo.pega('.roda'),
        { scale: 0, transformOrigin: '50% 50%', duration: 0.4 },
        em0 + 0.4,
      );

      tl.fromTo(
        alvo.pega('.estrada'),
        { x: 300 },
        { x: -500, duration: saida - em0, ease: 'none', immediateRender: false },
        em0,
      );

      tl.from(alvo.pega('.estrada'), { opacity: 0, duration: 0.4 }, em0 + 0.3);

      tl.to(
        alvo.pega('.corpo'),
        { y: -9, duration: 0.16, yoyo: true, repeat: 13, ease: 'sine.inOut' },
        em0 + 0.9,
      );

      som('risco', em0 + 0.2, 0.25);

      return alvo;
    },
    agen(em0, saida, { lugar }) {
      const alvo = rascunho(desenhos, criar, lugar, sorteio);
      const [certo] = alvo.tracos.splice(-1);

      desenhar(alvo, em0 + 0.15, 0.6);
      tl.to(alvo.pega('.tortos'), { opacity: 0.18, duration: 0.5 }, em0 + 1.5);

      tl.to(
        certo,
        { attr: { 'stroke-dashoffset': 0 }, duration: 0.7, ease: 'power3.inOut' },
        em0 + 1.4,
      );

      [0.15, 0.4, 0.65].forEach((d) => som('risco', em0 + d, 0.25));
      som('marcador', em0 + 1.45, 0.35);

      return alvo;
    },
    tecn(em0, saida, { r }) {
      const alvo = campainha(desenhos, criar, CENTRO);

      desenhar(alvo, em0 + 0.15, 0.6);
      tl.set(alvo.el.querySelectorAll('.onda'), { opacity: 0 }, 0);

      [1.1, 1.75].forEach((d) => {
        tl.to(
          ponto,
          { scale: (r / RAIO) * 0.82, duration: 0.09, yoyo: true, repeat: 1 },
          em0 + d - 0.05,
        );

        tl.fromTo(
          alvo.el.querySelectorAll('.onda'),
          { opacity: 1 },
          { opacity: 0, duration: 0.5, stagger: 0.05, immediateRender: false },
          em0 + d + 0.05,
        );

        som('plim', em0 + d, 0.4);
      });

      return alvo;
    },
    soft(em0) {
      const alvo = chave(desenhos, criar, CENTRO);

      tl.set(alvo.pega('.trilho'), { x: 0 }, 0);
      desenhar(alvo, em0 + 0.15, 0.7);
      tl.to(alvo.pega('.trilho'), { x: -250, duration: 0.45, ease: 'back.inOut(1.6)' }, em0 + 1.35);
      som('interruptor', em0 + 1.6, 0.6);

      return alvo;
    },
  };

  /** O funil real desse negócio: o ponto do filme pousa na bolinha da etapa. */
  function mostrarFunil(id, em0) {
    const largura = 960;
    const { lista, ponto: bolinha } = tomadas[`e6-34-${id}`].marcas;
    const zoom = largura / lista.w;
    const altura = Math.round(lista.h * zoom);
    const topo = 1040 - altura;
    const tela = pecas.tela(palco, `e6-34-${id}`, {
      moldura: 'solta',
      largura,
      altura,
      x: 60,
      y: topo,
      foco: lista,
      cursor: false,
    });

    // O enquadramento é exato: a lista inteira ocupa o visor.
    tela.estado.zoom = zoom;
    tela.estado.cx = lista.x + lista.w / 2;
    tela.estado.cy = lista.y + lista.h / 2;

    tl.set(tela.el, { autoAlpha: 0 }, 0);
    tl.set(tela.el, { autoAlpha: 1 }, em0);
    tl.from(tela.el, { y: 90, opacity: 0, duration: 0.5, ease: 'expo.out' }, em0);

    levar(
      {
        x: 60 + (bolinha.x + bolinha.w / 2 - lista.x) * zoom,
        y: topo + (bolinha.y + bolinha.h / 2 - lista.y) * zoom,
      },
      (bolinha.w / 2) * zoom + 1,
      em0,
      0.55,
      { ease: 'power3.inOut' },
    );

    som('soltar', em0 + 0.5, 0.45);

    // Pousado, o ponto do filme cede o lugar ao da tela, e a câmera chega perto da etapa.
    const perto = 3.9;
    const alvo = {
      zoom: perto,
      cx: lista.x + 40 + largura / perto / 2,
      cy: bolinha.y + bolinha.h / 2,
    };

    tl.set(ponto, { autoAlpha: 0 }, em0 + 0.6);
    tl.to(tela.estado, { ...alvo, duration: 1.5, ease: 'power2.inOut' }, em0 + 0.6);

    tl.set(
      ponto,
      {
        autoAlpha: 1,
        ...aqui({
          x: 60 + largura / 2 + (bolinha.x + bolinha.w / 2 - alvo.cx) * perto,
          y: topo + altura / 2,
        }),
        scale: ((bolinha.w / 2) * perto + 1) / RAIO,
      },
      em0 + 2.2,
    );

    return tela.el;
  }

  NEGOCIOS.forEach((negocio) => {
    const { id, cor, fundo: claro, lugar, r } = negocio;
    const troca = em + vozes[id].dur - 0.1;
    const sai = troca + 2.35;

    tingir(cor, claro, em - 0.35);
    levar(lugar, r, em - 0.45);
    verso(id, versos[id], em, { ate: sai - 0.1 });
    apagar(cenas[id](em, troca + 0.2, negocio), troca - 0.08);

    tl.to(
      mostrarFunil(id, troca),
      { y: -50, opacity: 0, duration: 0.3, ease: 'power2.in' },
      sai - 0.1,
    );

    em = sai + 0.3;
  });

  // 3. A grade igual para todos: o ponto vira quadrado
  const lado = 128;
  const passo = 172;
  const casas = [];

  for (let linha = -3; linha <= 2; linha += 1) {
    for (let coluna = -3; coluna <= 3; coluna += 1) {
      if (linha || coluna) {
        casas.push({
          linha,
          coluna,
          el: criar(desenhos, {
            classe: 'abs',
            left: CENTRO.x + coluna * passo - lado / 2,
            top: CENTRO.y + linha * passo - lado / 2,
            width: lado,
            height: lado,
            borderRadius: 22,
            background: '#ccd4e2',
          }),
        });
      }
    }
  }

  const elementos = casas.map((casa) => casa.el);

  tingir(AZUL, NEVOA, em - 0.35);
  levar(CENTRO, RAIO, em - 0.45);
  tl.from(elementos, { scale: 0, duration: 0.5, stagger: 0.012, ease: 'expo.out' }, em - 0.2);

  fim = verso('igual', 'Quando o sistema é igual para todo mundo, alguém precisa se dobrar.', em, {
    top: 1160,
    fontSize: 74,
  });

  const dobra = em + vozes.igual.dur - 1;

  tl.to(ponto, { borderRadius: '17%', duration: 0.5, ease: 'power3.inOut' }, dobra);
  tl.to(ponto, { backgroundColor: '#ccd4e2', duration: 0.5 }, dobra + 0.1);
  som('arrastar', dobra, 0.4);
  em = fim + 1.15;

  // 4. Quem se dobra é o sistema
  tl.to(ponto, { borderRadius: '50%', backgroundColor: AZUL, duration: 0.4 }, em);
  tl.to(ponto, { scale: 1.75, duration: 0.8, ease: 'back.out(1.8)' }, em + 0.1);
  som('sopro_longo', em, 0.45);

  casas.forEach(({ el, linha, coluna }) => {
    const longe = Math.hypot(linha, coluna);

    tl.to(
      el,
      {
        x: (coluna / longe) * (120 / longe),
        y: (linha / longe) * (120 / longe),
        borderRadius: Math.min(64, 22 + 70 / longe),
        scale: 1 - 0.16 / longe,
        duration: 0.9,
        ease: 'back.out(1.6)',
      },
      em + 0.1 + longe * 0.07,
    );
  });

  fim = verso('prefere', 'A gente prefere|que seja o sistema.', em, { top: 1200, fontSize: 88 });
  em = fim + 0.95;

  tl.to(elementos, { scale: 0, duration: 0.35, stagger: 0.006, ease: 'power3.in' }, em - 0.5);

  // 5. O mesmo desenho, um tom por vez, e a marca
  levar(simboloEm, RAIO, em - 0.45);
  erguer(em - 0.1);
  fim = verso('tom', 'Cada negócio|tem o seu tom.', em, { fontSize: 112, top: 1090 });

  NEGOCIOS.forEach(({ cor }, i) => {
    tl.to(ponto, { backgroundColor: cor, duration: 0.16 }, em + 0.35 + i * 0.5);
    som('pop', em + 0.35 + i * 0.5, 0.28);
  });

  em = fim + 0.9;
  tl.to(fundo, { backgroundColor: TINTA, duration: 0.6, ease: 'power2.inOut' }, em - 0.35);
  tl.to(barras, { backgroundColor: '#fff', duration: 0.6, ease: 'power2.inOut' }, em - 0.35);
  tl.to(ponto, { backgroundColor: AZUL, duration: 0.5 }, em - 0.35);
  som('plim', em, 0.45);
  falar('marca', em + 0.1);

  const nome = criar(palco, {
    classe: 'abs',
    html: pecas.palavra({ altura: 170, cor: '#fff' }),
    left: 0,
    top: 1060,
    width: 1080,
    textAlign: 'center',
  });

  tl.from(nome, { opacity: 0, y: 40, duration: 0.7, ease: 'power3.out' }, em);

  const lema = frase(palco, 'Seu jeito de vender.', {
    left: 90,
    top: 1290,
    width: 900,
    fontSize: 72,
    textAlign: 'center',
    color: '#fff',
  });
  const [, ...ditas] = vozes.marca.palavras;

  lema.palavras.forEach((palavra, i) =>
    tl.from(
      palavra,
      { opacity: 0, y: 24, duration: 0.5, ease: 'power3.out' },
      em + 0.1 + (ditas[i]?.ini ?? 1) - 0.08,
    ),
  );

  return em + vozes.marca.dur + 1.6;
}
