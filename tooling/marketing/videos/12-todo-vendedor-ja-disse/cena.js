/**
 * @file Reel "Todo vendedor já disse": as desculpas de sempre caem em papéis sobre a mesa, um por
 * batida. O último papel da pilha é a tela real, onde "vou ligar amanhã" ganha dia e hora.
 */
import { papel } from './papeis.js';

const BATIDA = 0.6;
const b = (n) => n * BATIDA;

export const config = {
  dur: b(34),
  tomadas: ['e2-tarefa'],
  trilha: {
    estilo: 'funk_minimal',
    bpm: 100,
    semente: 12,
    volume: 0.85,
    secoes: [
      { ate: b(12), energia: 0.55 },
      { ate: b(14), energia: 0.95 },
      { ate: b(17), energia: 0, corte: true },
      { ate: b(28), energia: 0.8 },
      { ate: b(29), energia: 0, corte: true },
      { ate: b(34), energia: 0.6 },
    ],
  },
};

/** Cada papel cai no tempo `em` (em batidas) e fica onde caiu. */
const PILHA = [
  {
    ...{ em: 0, tipo: 'caderno', texto: '“Vou ligar|amanhã.”', letra: 138 },
    ...{ x: 90, y: 590, w: 880, h: 760, giro: -4, de: [-200, -900] },
  },
  {
    ...{ em: 2, tipo: 'adesivo', texto: '“Tá quase|fechando.”', letra: 124 },
    ...{ x: 190, y: 700, w: 800, h: 740, giro: 6, de: [900, 200] },
  },
  {
    ...{ em: 4, tipo: 'guardanapo', texto: '“Ele|visualizou.”', letra: 138 },
    ...{ x: 70, y: 640, w: 890, h: 780, giro: -7, de: [-1000, 300] },
  },
  {
    ...{ em: 6, tipo: 'recibo', texto: '“Só falta|o sócio ver.”', letra: 112 },
    ...{ x: 130, y: 590, w: 840, h: 920, giro: 3, de: [300, -1200] },
  },
  {
    ...{ em: 9, tipo: 'envelope', texto: '“Semana que vem|ele assina.”', letra: 94 },
    ...{ x: 50, y: 700, w: 960, h: 720, giro: -3, de: [-1100, -100] },
  },
];

const REPETIDOS = [
  { em: 12, x: 330, y: 600, giro: 9, tipo: 'adesivo' },
  { em: 12.5, x: 40, y: 1010, giro: -11, tipo: 'caderno' },
  { em: 13, x: 330, y: 1130, giro: 6, tipo: 'guardanapo' },
  { em: 13.5, x: 60, y: 700, giro: -5, tipo: 'recibo' },
];

export function montar({ palco, tl, pecas, som }) {
  const { criar, frase } = pecas;

  palco.style.background = '#f2665c';

  const mesa = criar(palco, { classe: 'camada', transformOrigin: '50% 50%' });
  const chamada = frase(palco, 'Todo vendedor|já disse:', {
    left: 90,
    top: 262,
    width: 900,
    fontSize: 116,
    zIndex: 5,
  });

  function cair({ el }, { em, giro, de, semente = 1 }) {
    const t = b(em);
    const lado = semente % 2 ? 1 : -1;

    tl.set(el, { autoAlpha: 0 }, 0);
    tl.set(el, { autoAlpha: 1 }, Math.max(0, t - 0.2));

    tl.fromTo(
      el,
      { x: de[0], y: de[1], rotation: giro + 28 * lado, scale: 1.5 },
      { x: 0, y: 0, rotation: giro, scale: 1, duration: 0.2, ease: 'power3.in' },
      t - 0.2,
    );

    // A mesa sente a pancada.
    tl.to(mesa, { y: 14, scale: 1.012, duration: 0.05, ease: 'power2.out' }, t);
    tl.to(mesa, { y: 0, scale: 1, duration: 0.22, ease: 'power2.out' }, t + 0.05);
    som('papel', t, 0.7, lado * 0.25);
    som('impacto_macio', t, 0.5);
  }

  const pilha = PILHA.map((dados, i) => {
    const peca = papel(pecas, mesa, { ...dados, semente: i + 3 });

    // O primeiro já está na mesa no quadro zero, ainda assentando.
    if (dados.em) {
      cair(peca, { ...dados, semente: i });
    } else {
      tl.fromTo(
        peca.el,
        { rotation: dados.giro - 3, scale: 1.05 },
        { rotation: dados.giro, scale: 1, duration: 0.4, ease: 'expo.out' },
        0,
      );

      som('papel', 0, 0.7);
    }

    return peca;
  });

  REPETIDOS.forEach((dados, i) => {
    const peca = papel(pecas, mesa, {
      ...{ texto: '“Amanhã.”', letra: 118, w: 680, h: 440, semente: i + 20 },
      ...dados,
      ...(dados.tipo === 'caderno' ? { w: 800 } : {}),
    });

    cair(peca, { ...dados, de: [i % 2 ? -900 : 900, -300], semente: i });
    pilha.push(peca);
  });

  // O papel que ninguém escreve
  const pergunta = papel(pecas, mesa, {
    ...{ tipo: 'escuro', texto: 'Amanhã,|quando?', letra: 190, semente: 40 },
    ...{ x: 70, y: 660, w: 920, h: 720 },
  });

  cair(pergunta, { em: 14, giro: -2, de: [0, 1300], semente: 1 });

  // 2. O último papel é a tela: "vou ligar amanhã" ganha dia e hora
  const trocar = (texto, t) => {
    const { el, palavras } = frase(palco, texto, {
      ...{ left: 90, top: 262, width: 900, fontSize: 132, zIndex: 5, janela: true },
    });

    tl.set(el, { autoAlpha: 0 }, 0);
    tl.set(el, { autoAlpha: 1 }, t);
    tl.from(palavras, { yPercent: 115, duration: 0.4, stagger: 0.05, ease: 'expo.out' }, t);

    return el;
  };
  const cola = criar(mesa, {
    classe: 'abs',
    left: 80,
    top: 600,
    width: 920,
    height: 900,
    zIndex: 1,
  });
  const tarefa = pecas.tela(cola, 'e2-tarefa', {
    ...{ moldura: 'solta', largura: 920, altura: 900, x: 0, y: 0 },
  });

  criar(cola, {
    ...{ classe: 'abs', left: 330, top: -34, width: 260, height: 74, zIndex: 5 },
    ...{ background: '#ffe9a8d9', transform: 'rotate(-3deg)', boxShadow: '0 3px 6px #460c0830' },
  });

  cair({ el: cola }, { em: 17, giro: -1.2, de: [200, 1500], semente: 1 });
  tl.set(chamada.el, { autoAlpha: 0 }, b(17));

  const vira = trocar('Escreve|o dia.', b(17));

  // Primeiro o título; o dia entra em quadro já escrito.
  tarefa.camera(0, 0, { x: 28, y: 200, w: 344, h: 336 }, { folga: 1 });

  const escreveu = tarefa.tocar(b(17.4), { de: 0, ate: 'titulo', velocidade: 1.15 });
  const criou = tarefa.tocar(escreveu + 0.01, { de: 'dia', ate: 'criou', velocidade: 0.85 });

  tarefa.camera(
    escreveu + 0.02,
    0.4,
    { x: 20, y: 334, w: 400, h: 390 },
    { folga: 1, ease: 'expo.out' },
  );

  const hora = escreveu + 0.45;
  const marcada = trocar('Terça,|às 10h.', hora);

  tl.set(vira, { autoAlpha: 0 }, hora);
  tarefa.tocar(criou, { de: 'criou', ate: 'tarefa' });
  tarefa.camera(criou + 0.1, 0.6, 'tarefa', { folga: 1.06, ease: 'expo.inOut' });
  som('plim', criou + 0.6, 0.5);

  // 3. A piada: a desculpa volta, agora sobre o próprio Matiz
  const ultima = papel(pecas, mesa, {
    ...{ tipo: 'adesivo', texto: '“Segunda|eu começo|a usar.”', letra: 158, semente: 60 },
    ...{ x: 60, y: 610, w: 960, h: 880 },
  });

  ultima.el.style.zIndex = 2;
  cair(ultima, { em: 29, giro: 3, de: [500, -1500], semente: 2 });
  tl.set(marcada, { autoAlpha: 0 }, b(28));
  tl.set(chamada.el, { autoAlpha: 1 }, b(28));

  criar(ultima.folha, {
    ...{ classe: 'abs', left: 74, top: 756, html: pecas.palavra({ altura: 66 }) },
  });

  return config.dur;
}
