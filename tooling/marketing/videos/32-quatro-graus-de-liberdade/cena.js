/**
 * @file Reel "Quatro graus de liberdade": um botão enorme com quatro posições. Cada uma mostra, no
 * visor, até onde o bot vai. Depois, a tela real em que a empresa faz essa escolha.
 */
import { desenharBotao } from './botao.js';
import { b, CENTRO, COMPASSO } from './medidas.js';
import { telaReal } from './tela-real.js';

export const config = {
  dur: b(10),
  tomadas: ['e6-32-autonomia'],
  trilha: {
    estilo: 'synth_noturno',
    bpm: 88,
    semente: 32,
    volume: 0.8,
    secoes: [
      { ate: b(1), energia: 0.35 },
      { ate: b(5), energia: 0.65 },
      { ate: b(8), energia: 0.85 },
      { ate: b(10), energia: 0.5 },
    ],
  },
};

const NIVEIS = [
  { nome: 'Faz|sozinho.', acao: 'Consultar horários livres' },
  { nome: 'Pede minha|aprovação.', acao: 'Reservar horário' },
  { nome: 'Passa para|a equipe.', acao: 'Remarcar agendamento' },
  { nome: 'Nunca|faz.', acao: 'Cancelar agendamento' },
];

export function montar({ palco, tl, pecas, som, aoQuadro }) {
  const { criar, frase } = pecas;

  criar(palco, { classe: 'camada', background: '#0f1b33' });

  const mesa = criar(palco, {
    classe: 'camada',
    transformOrigin: `${CENTRO.x}px ${CENTRO.y}px`,
  });
  const botao = desenharBotao(mesa, criar, CENTRO);
  const coroa = botao.pega('coroa');
  const parte = Object.fromEntries(
    ['linha', 'subida', 'alvo', 'equipe', 'porta', 'aprovar', 'vazio', 'bot', 'trilha'].map(
      (nome) => [nome, botao.pega(nome)],
    ),
  );
  const seta = criar(mesa, {
    classe: 'abs',
    left: CENTRO.x - 26,
    top: CENTRO.y - 542,
    width: 52,
    height: 52,
    borderRadius: 26,
    background: '#2d5bff',
    border: '10px solid #0f1b33',
  });

  // 1. De perto, com a pergunta no visor
  tl.set(coroa, { svgOrigin: '0 0' }, 0);
  tl.set(mesa, { scale: 1.32, y: 960 - CENTRO.y }, 0);
  tl.set(Object.values(parte), { autoAlpha: 0 }, 0);
  tl.set(seta, { scale: 0 }, 0);

  const pergunta = frase(palco, 'Quanta|liberdade você|dá ao bot?', {
    left: 140,
    top: 795,
    width: 800,
    fontSize: 104,
    textAlign: 'center',
    janela: true,
  });

  tl.from(
    pergunta.palavras,
    { yPercent: 120, duration: 0.5, stagger: 0.05, ease: 'expo.out' },
    0.02,
  );

  const batida = COMPASSO / 4;

  [0, 1, 2, 2.5].forEach((n, i) => {
    tl.to(coroa, { rotation: 24 * (i + 1), duration: 0.24, ease: 'back.out(2.2)' }, n * batida);
    som('interruptor', n * batida, 0.55);
  });

  // 2. O botão desce e as posições chegam girando junto
  const roda = criar(palco, {
    classe: 'camada',
    transformOrigin: `${CENTRO.x}px ${CENTRO.y}px`,
  });
  const placas = NIVEIS.map(({ nome, acao }, i) => {
    const placa = criar(roda, {
      classe: 'camada',
      transformOrigin: `${CENTRO.x}px ${CENTRO.y}px`,
      transform: `rotate(${i * 90}deg)`,
    });

    frase(placa, nome, {
      left: 60,
      top: 262,
      width: 960,
      fontSize: 160,
      lineHeight: 1,
      textAlign: 'center',
      color: '#fff',
    });

    criar(placa, {
      classe: 'abs txt',
      html: acao,
      left: 190,
      top: 600,
      width: 700,
      textAlign: 'center',
      font: "500 50px 'Inter'",
      color: '#aebbd6',
    });

    return placa;
  });

  tl.set(roda, { rotation: 90 }, 0);
  tl.set(placas, { autoAlpha: 0 }, 0);

  tl.to(
    pergunta.palavras,
    { yPercent: -150, duration: 0.25, stagger: 0.015, ease: 'power3.in' },
    b(1) - 0.6,
  );

  tl.to(mesa, { scale: 1, y: 0, duration: 0.6, ease: 'expo.inOut' }, b(1) - 0.52);
  tl.to(seta, { scale: 1, duration: 0.3, ease: 'back.out(2)' }, b(1) + 0.2);
  som('sopro_curto', b(1) - 0.3, 0.45);

  /** Gira uma posição: coroa, letreiro e um tranco na câmera. */
  function girar(i) {
    const em = b(1 + i);

    tl.set(placas[i], { autoAlpha: 1 }, em - 0.2);
    tl.to(roda, { rotation: -90 * i, duration: 0.5, ease: 'back.out(1.25)' }, em - 0.16);
    tl.to(coroa, { rotation: -90 * i, duration: 0.5, ease: 'back.out(1.25)' }, em - 0.16);

    if (i) {
      tl.set(placas[i - 1], { autoAlpha: 0 }, em + 0.3);
    }

    som('interruptor', em, 0.8);
    som('impacto_macio', em, 0.35);
  }

  const mostrar = (nomes, em) =>
    tl.to(
      nomes.map((nome) => parte[nome]),
      { autoAlpha: 1, duration: 0.2 },
      em,
    );
  const esconder = (nomes, em) =>
    tl.to(
      nomes.map((nome) => parte[nome]),
      { autoAlpha: 0, duration: 0.15 },
      em,
    );
  const { bot } = parte;

  NIVEIS.forEach((_, i) => girar(i));
  tl.set(parte.trilha, { autoAlpha: 1 }, 0.1);

  // Faz sozinho: vai e chega
  let em = b(1);

  tl.set(bot, { x: -190, y: 0 }, em - 0.1);
  mostrar(['linha', 'alvo', 'bot'], em + 0.05);

  [0.45, 1.5].forEach((d) => {
    tl.fromTo(
      bot,
      { x: -190, scale: 1 },
      { x: 190, duration: 0.7, ease: 'power2.inOut', immediateRender: false },
      em + d,
    );

    tl.to(parte.alvo, { attr: { r: 48 }, duration: 0.1, yoyo: true, repeat: 1 }, em + d + 0.62);
    som('pop', em + d + 0.62, 0.45);
  });

  esconder(['linha', 'alvo', 'bot'], b(2) - 0.2);

  // Pede minha aprovação: para na porta até alguém tocar em Aprovar
  em = b(2);
  tl.set(bot, { x: -190, scale: 1 }, em);
  mostrar(['linha', 'alvo', 'bot', 'porta'], em + 0.05);
  tl.to(bot, { x: -56, duration: 0.4, ease: 'power3.out' }, em + 0.35);
  mostrar(['aprovar'], em + 0.7);
  tl.from(parte.aprovar, { y: 30, duration: 0.3, ease: 'back.out(2)' }, em + 0.7);

  tl.to(
    parte.aprovar,
    { scale: 0.88, transformOrigin: '50% 50%', duration: 0.1, yoyo: true, repeat: 1 },
    em + 1.55,
  );

  som('toque', em + 1.6, 0.7);
  tl.to(parte.porta, { y: -150, opacity: 0, duration: 0.25, ease: 'power3.in' }, em + 1.68);
  tl.to(bot, { x: 190, duration: 0.45, ease: 'power2.inOut' }, em + 1.85);
  som('pop', em + 2.25, 0.45);
  esconder(['linha', 'alvo', 'bot', 'aprovar', 'porta'], b(3) - 0.2);

  // Passa para a equipe: a trilha sobe até as pessoas
  em = b(3);
  tl.set(bot, { x: -190, y: 60 }, em);
  mostrar(['subida', 'equipe', 'bot'], em + 0.05);
  tl.to(bot, { x: -40, duration: 0.45, ease: 'power2.in' }, em + 0.45);
  tl.to(bot, { x: 0, duration: 0.3, ease: 'power2.out' }, em + 0.9);
  tl.to(bot, { y: -30, duration: 0.35, ease: 'power2.inOut' }, em + 0.95);
  tl.to(bot, { scale: 0, transformOrigin: '50% 50%', duration: 0.2 }, em + 1.3);

  tl.to(
    parte.equipe.children,
    { fill: '#2d5bff', y: -14, duration: 0.18, stagger: 0.09, ease: 'back.out(3)' },
    em + 1.35,
  );

  [0, 1, 2].forEach((n) => som('pop', em + 1.35 + n * 0.09, 0.35));
  esconder(['subida', 'equipe', 'bot'], b(4) - 0.2);

  // Nunca faz: o ponto apaga e sobra o contorno
  em = b(4);
  tl.set(bot, { x: 0, y: 0, scale: 1.6 }, em);
  mostrar(['bot'], em + 0.02);
  tl.to(bot, { scale: 0, duration: 0.4, ease: 'back.in(2)' }, em + 0.5);
  mostrar(['vazio'], em + 0.75);
  tl.from(parte.vazio, { attr: { r: 20 }, duration: 0.5, ease: 'expo.out' }, em + 0.75);
  tl.to(parte.vazio, { rotation: 60, transformOrigin: '50% 50%', duration: 1.9 }, em + 0.75);
  som('erro_suave', em + 0.75, 0.3);

  esconder(['vazio'], b(5) - 0.35);
  telaReal({ palco, tl, pecas, som, aoQuadro, mesa, roda });

  return config.dur;
}
