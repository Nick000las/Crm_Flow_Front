/**
 * @file Reel "Por que a gente perde": doze fichas dizem a mesma palavra. Viradas, cada uma conta outra
 * história; arrumadas, mostram o que se repete. Uma delas cresce e vira o negócio na tela.
 */
export const config = {
  dur: 26,
  tomadas: ['e3-perdeu'],
  trilha: {
    estilo: 'folk_aberto',
    bpm: 92,
    semente: 15,
    volume: 0.75,
    secoes: [
      { ate: 3, energia: 0.35 },
      { ate: 9.4, energia: 0.5 },
      { ate: 13.4, energia: 0.7 },
      { ate: 21.6, energia: 0.6 },
      { ate: 26, energia: 0.85 },
    ],
  },
  narracao: [
    { id: 'abre', texto: 'Preço não explica por que você perdeu.' },
    {
      id: 'vira',
      texto: 'Às vezes foi o prazo. Às vezes, a verba. Às vezes, o cliente só parou de responder.',
    },
    { id: 'junta', texto: 'Com motivos claros, dá para ver o que se repete.' },
    { id: 'tela', texto: 'No Matiz, ao mover para Perdeu, o motivo é pedido na hora.' },
    { id: 'lista', texto: 'E a lista usa as palavras da sua empresa.' },
    { id: 'fim', texto: 'Na sexta, confira os seus.' },
  ].map((fala) => ({ voz: 'pf_dora', velocidade: 1.03, ...fala })),
};

const TINTA = '#0f1b33';
const VIOLETA = '#7a5af8';
const LARGURA = 300;
const ALTURA = 238;

// O que cada ficha dizia de verdade
const MOTIVOS = ['prazo', 'verba', 'silencio', 'preco'];
const ROTULOS = {
  prazo: 'Prazo de entrega',
  verba: 'Sem verba agora',
  silencio: 'Parou de responder',
  preco: 'Preço',
};
const FICHAS = [
  ...['prazo', 'verba', 'silencio'],
  ...['verba', 'prazo', 'prazo'],
  ...['silencio', 'preco', 'verba'],
  ...['prazo', 'silencio', 'prazo'],
];

const simples = (texto) =>
  texto
    .normalize('NFD')
    .replaceAll(/[^a-z]/gi, '')
    .toLowerCase();

export function montar({ palco, tl, pecas, som, falar, falas, vozes, aoQuadro }) {
  const { criar, frase } = pecas;

  palco.style.background = '#e9ecf5';

  const quando = (id, palavra) => {
    const dita = vozes[id].palavras.find((p) => simples(p.texto) === simples(palavra));

    return falas.find((f) => f.id === id).t + dita.ini;
  };

  let t = falar('abre', 0.3);

  t = falar('vira', t + 0.5);
  t = falar('junta', t + 0.55);

  const cresce = t + 0.7;

  t = falar('tela', cresce + 0.5);
  t = falar('lista', t + 0.45);

  const encerra = t + 0.6;

  t = falar('fim', encerra + 0.35);

  const dur = Math.ceil((t + 1.9) * 30) / 30;

  // ---- 1. Doze fichas iguais
  const casa = (i) => ({ x: 70 + (i % 3) * 320, y: 500 + Math.floor(i / 3) * 262 });
  const mesa = criar(palco, { classe: 'camada' });
  const acaso = pecas.sorteio(15);
  const fichas = FICHAS.map((motivo, i) => {
    const el = criar(mesa, {
      classe: 'abs',
      left: 0,
      top: 0,
      width: LARGURA,
      height: ALTURA,
      borderRadius: 26,
      background: '#fff',
      boxShadow: '0 18px 34px -20px rgb(15 27 51 / 45%)',
      overflow: 'hidden',
    });

    // Furo e pauta de ficha de arquivo
    criar(el, {
      classe: 'abs',
      left: 0,
      top: 0,
      width: '100%',
      height: 16,
      background: TINTA,
    });

    const texto = (html, tamanho, cor) =>
      criar(el, {
        classe: 'abs txt',
        left: 26,
        top: 16,
        width: LARGURA - 44,
        height: ALTURA - 16,
        display: 'flex',
        alignItems: 'center',
        font: `600 ${tamanho}px/1.06 'Plus Jakarta Sans'`,
        letterSpacing: '-0.035em',
        color: cor,
        html,
      });
    const frente = texto('Preço', 84, TINTA);
    const verso = texto(ROTULOS[motivo], motivo === 'preco' ? 84 : 54, TINTA);
    const { x, y } = casa(i);

    tl.set(verso, { autoAlpha: 0 }, 0);

    tl.fromTo(
      el,
      { x: x + (acaso() - 0.5) * 200, y: y - 700, rotation: (acaso() - 0.5) * 50 },
      {
        x,
        y,
        rotation: (acaso() - 0.5) * 3,
        duration: 0.34,
        ease: 'power3.out',
      },
      i * 0.07,
    );

    if (i % 2 === 0) {
      som('papel', i * 0.07 + 0.1, 0.35);
    }

    return { el, frente, verso, motivo, i, x, y };
  });

  // A frase falada mora em cima, grande: é o título e a legenda ao mesmo tempo.
  const blocos = [
    ['abre', 'Preço não explica', 'por que você perdeu.'],
    ['vira', 'Às vezes foi', 'o prazo.'],
    ['vira', 'Às vezes,', 'a verba.'],
    ['vira', 'Às vezes, o cliente', 'só parou de responder.'],
    ['junta', 'Com motivos claros,', 'dá para ver o que se repete.'],
    ['tela', 'No Matiz, ao mover', 'para Perdeu,'],
    ['tela', 'o motivo é pedido', 'na hora.'],
    ['lista', 'E a lista usa as palavras', 'da sua empresa.'],
  ];
  const usadas = {};
  const falados = blocos.map(([id, ...linhas]) => {
    const el = criar(palco, {
      classe: 'abs txt',
      left: 80,
      top: 250,
      font: "700 76px/1.14 'Plus Jakarta Sans'",
      letterSpacing: '-0.04em',
      whiteSpace: 'nowrap',
      color: '#8b97b3',
    });
    const inicio = falas.find((f) => f.id === id).t;
    const palavras = linhas.flatMap((linha, i) => {
      if (i) {
        el.append(document.createElement('br'));
      }

      return linha.split(' ').map((texto) => {
        const s = document.createElement('span');
        const dita = vozes[id].palavras[(usadas[id] = (usadas[id] ?? -1) + 1)];

        s.textContent = texto;
        el.append(s, ' ');

        return { s, t: inicio + dita.ini };
      });
    });

    return { el, palavras, t: palavras[0].t };
  });

  aoQuadro((agora) => {
    falados.forEach(({ el, palavras, t: de }, i) => {
      const viva =
        agora >= (i ? de - 0.08 : 0.85) && agora < (falados[i + 1]?.t ?? Infinity) - 0.08;

      el.style.visibility = viva ? 'visible' : 'hidden';
      palavras.forEach(({ s, t: dita }) => (s.style.color = agora >= dita - 0.04 ? TINTA : ''));
    });
  });

  // "Por que você perdeu?": as fichas balançam a cabeça
  tl.to(
    fichas.map(({ el }) => el),
    { rotation: '+=5', duration: 0.09, yoyo: true, repeat: 5, stagger: 0.01, ease: 'sine.inOut' },
    quando('abre', 'nao'),
  );

  // ---- 2. Virar
  const virar = ({ el, frente, verso }, em) => {
    tl.to(el, { scaleX: 0, duration: 0.14, ease: 'power2.in' }, em);
    tl.set(frente, { autoAlpha: 0 }, em + 0.14);
    tl.set(verso, { autoAlpha: 1 }, em + 0.14);
    tl.to(el, { scaleX: 1, duration: 0.24, ease: 'back.out(1.8)' }, em + 0.14);
    som('virada_pagina', em, 0.3);
  };
  const ditas = {
    prazo: quando('vira', 'prazo') - 0.2,
    verba: quando('vira', 'verba') - 0.2,
    silencio: quando('vira', 'parou') - 0.15,
  };

  for (const motivo of ['prazo', 'verba', 'silencio']) {
    fichas
      .filter((ficha) => ficha.motivo === motivo)
      .forEach((ficha, k) => virar(ficha, ditas[motivo] + k * 0.09));
  }

  // ---- 3. Arrumar pelo que se repete
  const arruma = quando('junta', 'claros') - 0.25;
  const pilha = (motivo, k) => ({
    x: 80 + k * 176,
    y: 556 + MOTIVOS.indexOf(motivo) * 240,
  });

  MOTIVOS.forEach((motivo, linha) => {
    const grupo = fichas.filter((ficha) => ficha.motivo === motivo);

    grupo.forEach(({ el, frente, verso, i }, k) => {
      const { x, y } = pilha(motivo, k);
      const em = arruma + i * 0.03;

      tl.to([frente, verso], { autoAlpha: 0, duration: 0.12 }, em);

      tl.to(
        el,
        {
          x,
          y,
          width: 160,
          height: 126,
          borderRadius: 18,
          rotation: 0,
          duration: 0.6,
          ease: 'expo.inOut',
        },
        em,
      );
    });

    const rotulo = criar(mesa, {
      classe: 'abs txt',
      html: ROTULOS[motivo],
      left: 80,
      top: 494 + linha * 240,
      font: "600 46px/1 'Plus Jakarta Sans'",
      letterSpacing: '-0.03em',
    });

    tl.from(
      rotulo,
      { autoAlpha: 0, x: -30, duration: 0.35, ease: 'expo.out' },
      arruma + 0.5 + linha * 0.07,
    );
  });

  som('arrastar', arruma, 0.45);
  som('soltar', arruma + 0.55, 0.45);

  // A fileira que mais se repete ganha a cor
  const destaque = quando('junta', 'repete') - 0.25;

  fichas
    .filter(({ motivo }) => motivo === 'prazo')
    .forEach(({ el }, k) => {
      tl.to(el, { background: VIOLETA, duration: 0.12 }, destaque + k * 0.06);
      tl.to(el, { y: '-=16', duration: 0.12, yoyo: true, repeat: 1 }, destaque + k * 0.06);
      som('pop', destaque + k * 0.06, 0.3);
    });

  // ---- 4. Uma ficha cresce e vira a tela
  const escolhida = fichas.find(({ motivo }) => motivo === 'prazo');
  const real = criar(palco, { classe: 'camada', zIndex: 6 });

  tl.set(escolhida.el, { zIndex: 5 }, cresce - 0.1);

  tl.to(
    escolhida.el,
    {
      x: 60,
      y: 470,
      width: 1100,
      height: 1500,
      borderRadius: 40,
      duration: 0.6,
      ease: 'expo.inOut',
    },
    cresce - 0.1,
  );

  som('sopro_longo', cresce - 0.1, 0.5);
  tl.set(real, { autoAlpha: 0 }, 0);
  tl.to(real, { autoAlpha: 1, duration: 0.2 }, cresce + 0.4);

  const tela = pecas.tela(real, 'e3-perdeu', {
    moldura: 'janela',
    largura: 1100,
    altura: 1456,
    x: 60,
    y: 470,
    foco: 'cartao',
  });

  // O gesto cabe na fala: solta em "Perdeu" quando a palavra é dita.
  const solta = quando('tela', 'perdeu');
  const inicio = cresce + 0.4;
  const ate = (de, fim) => tela.marca(fim).t - tela.marca(de).t;

  tela.estado.t = 0;

  tela.tocar(inicio, {
    de: 'pega',
    ate: 'soltou',
    velocidade: ate('pega', 'soltou') / (solta - inicio),
  });

  tela.camera(inicio + 0.3, solta - inicio - 0.3, 'faixa', { folga: 2.1, ease: 'power2.inOut' });

  const pergunta = solta + 0.1;

  tela.tocar(pergunta, { de: 'soltou', ate: 'abriu', velocidade: 1.1 });
  tela.camera(pergunta, 0.6, 'dialogo', { folga: 1.02 });

  tela.tocar(pergunta + 1.2, {
    de: 'abriu',
    ate: 'confirmou',
    velocidade: ate('abriu', 'confirmou') / (encerra + 0.1 - pergunta - 1.2),
  });

  const vaiConfirmar =
    pergunta +
    1.2 +
    (ate('abriu', 'escolheu') / ate('abriu', 'confirmou')) * (encerra + 0.1 - pergunta - 1.2);

  tela.camera(vaiConfirmar, 0.45, 'rodape', { folga: 1.02 });

  // ---- 5. A chamada
  const final = criar(palco, { classe: 'camada', background: VIOLETA, zIndex: 9 });

  tl.fromTo(
    final,
    { clipPath: 'inset(100% 0% 0% 0%)' },
    { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.5, ease: 'expo.inOut' },
    encerra,
  );

  som('sopro_curto', encerra + 0.05, 0.5);

  const chamada = frase(final, 'Salve e confira|os seus motivos|na sexta.', {
    left: 80,
    top: 420,
    width: 920,
    fontSize: 124,
    fontWeight: 700,
    color: '#fff',
    janela: true,
    textWrap: 'nowrap',
  });

  tl.from(
    chamada.palavras,
    { yPercent: 115, duration: 0.5, stagger: 0.05, ease: 'expo.out' },
    encerra + 0.3,
  );

  // Três fichas em branco, à espera do próximo motivo
  [0, 1, 2].forEach((i) => {
    const ficha = criar(final, {
      classe: 'abs',
      left: 80 + i * 200,
      top: 960,
      width: 360,
      height: 286,
      borderRadius: 30,
      background: '#fff',
      overflow: 'hidden',
      rotate: `${(i - 1) * 6}deg`,
      boxShadow: '0 24px 44px -24px rgb(15 27 51 / 55%)',
    });

    criar(ficha, { classe: 'abs', left: 0, top: 0, width: 360, height: 20, background: TINTA });

    for (const y of [104, 160, 216]) {
      criar(ficha, {
        classe: 'abs',
        left: 34,
        top: y,
        width: y === 216 ? 150 : 292,
        height: 8,
        borderRadius: 4,
        background: '#d9def0',
      });
    }

    tl.from(
      ficha,
      { y: 900, rotation: 20, duration: 0.5, ease: 'back.out(1.2)' },
      encerra + 0.45 + i * 0.1,
    );

    som('papel', encerra + 0.55 + i * 0.1, 0.35);
  });

  const marcaFinal = criar(final, {
    classe: 'abs',
    left: 84,
    top: 1320,
    html: pecas.logotipo({ altura: 96, escuro: true, ponto: '#fff' }),
  });

  tl.from(marcaFinal, { autoAlpha: 0, y: 24, duration: 0.4, ease: 'power3.out' }, encerra + 1);

  return dur;
}
