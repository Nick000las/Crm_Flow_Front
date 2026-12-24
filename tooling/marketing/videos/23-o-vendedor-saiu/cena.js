/**
 * @file Reel "O vendedor saiu": uma cadeira vazia, um crachá e um telefone, em traço. A história é
 * de cuidado, não de culpa: o que foi combinado fica na ficha e a próxima pessoa começa dali.
 */
export const config = {
  dur: 38,
  tomadas: ['e4-conversa', 'e4-troca'],
  trilha: {
    estilo: 'piano_intimo',
    bpm: 72,
    semente: 23,
    volume: 0.62,
    secoes: [
      { ate: 9, energia: 0.25 },
      { ate: 16, energia: 0.45 },
      { ate: 30, energia: 0.65 },
      { ate: 38, energia: 0.35 },
    ],
  },
  narracao: [
    { id: 'saiu', texto: 'Seu vendedor pediu demissão.', voz: 'pf_dora', velocidade: 0.94 },
    {
      id: 'cracha',
      texto: 'Cumpriu o aviso, agradeceu e devolveu o crachá.',
      voz: 'pf_dora',
      velocidade: 0.96,
    },
    {
      id: 'liga',
      texto: 'Na segunda, um cliente dele liga: ficou certo aquele desconto?',
      voz: 'pf_dora',
      velocidade: 0.98,
    },
    { id: 'silencio', texto: 'E ninguém na sala sabe.', voz: 'pf_dora', velocidade: 0.94 },
    {
      id: 'ficha',
      texto:
        'No Matiz, a resposta está na ficha do cliente. O que foi combinado, quando e por quem.',
      voz: 'pf_dora',
      velocidade: 0.98,
    },
    {
      id: 'troca',
      texto: 'Você passa os clientes para outra pessoa, e o histórico continua lá.',
      voz: 'pf_dora',
      velocidade: 0.98,
    },
    {
      id: 'fim',
      texto: 'As pessoas mudam. A história do cliente fica.',
      voz: 'pf_dora',
      velocidade: 0.92,
    },
  ],
};

const AMBAR = '#f5a623';
const GIZ = '#e9edf6';

/** A sala vazia: cadeira, crachá e telefone. A capa usa o mesmo desenho. */
export const SALA = `<svg width="1080" height="1920" viewBox="0 0 1080 1920" fill="none" style="overflow:visible"
    stroke="${GIZ}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round">
    <path class="risco chao" d="M-500 1330 H1600" stroke="#3b4a63"/>
    <g class="cadeira">
      <g class="gira">
        <path class="risco" d="M560 640 h180 a56 56 0 0 1 56 56 l-22 244 a50 50 0 0 1 -50 46 h-148 a50 50 0 0 1 -50 -46 l-22 -244 a56 56 0 0 1 56 -56 z"/>
        <path class="risco" d="M650 986 v44"/>
        <path class="risco" d="M500 1030 h300 a38 38 0 0 1 0 76 h-300 a38 38 0 0 1 0 -76 z"/>
        <path class="risco" d="M462 1060 v-104 h-26 h64"/>
        <path class="risco" d="M838 1060 v-104 h26 h-64"/>
      </g>
      <path class="risco" d="M650 1106 v112"/>
      <path class="risco" d="M650 1218 L500 1286 M650 1218 L800 1286 M650 1218 V1290"/>
      <g class="roda"><circle cx="496" cy="1306" r="17"/><circle cx="804" cy="1306" r="17"/><circle cx="650" cy="1308" r="17"/></g>
    </g>
    <g class="cracha" stroke="${AMBAR}">
      <path class="cordao" d="M726 628 L690 800 M754 628 L690 800"/>
      <rect class="cartao" x="626" y="800" width="128" height="172" rx="18" fill="#0f1b33"/>
      <circle cx="690" cy="862" r="24"/>
      <g fill="${AMBAR}" stroke="none" font-family="Plus Jakarta Sans" font-size="33" font-weight="600" text-anchor="middle">
        <text class="nome" x="690" y="936">Rafael</text><text class="nome" x="690" y="936">Bianca</text>
      </g>
    </g>
    <g class="fone">
      <rect x="236" y="1010" width="190" height="320" rx="32" fill="#0f1b33"/>
      <path d="M306 1040 h50"/>
      <circle cx="331" cy="1160" r="34" stroke="${AMBAR}"/>
      <path d="M286 1240 q45 -44 90 0" stroke="${AMBAR}"/>
    </g>
    <g class="ondas" stroke="${AMBAR}">
      <path d="M200 1090 q-34 60 0 120"/><path d="M160 1060 q-54 90 0 180"/>
      <path d="M462 1090 q34 60 0 120"/><path d="M502 1060 q54 90 0 180"/>
    </g>
  </svg>`;

export function montar({ palco, tl, pecas, som, falar, falas, vozes }) {
  const { criar, frase } = pecas;

  criar(palco, { classe: 'camada', background: '#0f1b33' });

  // Tempos saem da voz
  const fimSaiu = falar('saiu', 0.35);
  const emCracha = fimSaiu + 0.7;
  const fimCracha = falar('cracha', emCracha);
  const emLiga = fimCracha + 0.8;
  const fimLiga = falar('liga', emLiga);
  const emSilencio = fimLiga + 0.55;
  const fimSilencio = falar('silencio', emSilencio);
  const emFicha = fimSilencio + 0.9;
  const fimFicha = falar('ficha', emFicha);
  const emTroca = fimFicha + 1.1;
  const fimTroca = falar('troca', emTroca);
  const emFim = fimTroca + 2.5;
  const fimFala = falar('fim', emFim);
  const dur = Math.ceil((fimFala + 2.2) * 30) / 30;

  // A sala, em traço
  const sala = criar(palco, { classe: 'abs', left: 0, top: 0, zIndex: 1 });

  sala.innerHTML = SALA;

  const pega = (seletor) => sala.querySelectorAll(seletor);
  const riscos = [...pega('.risco')];

  riscos.forEach((risco) => {
    risco.setAttribute('pathLength', 1);
    risco.style.strokeDasharray = '1 1';
  });

  tl.fromTo(
    riscos,
    { strokeDashoffset: 1 },
    { strokeDashoffset: 0, duration: 0.9, stagger: 0.09, ease: 'power2.inOut' },
    0,
  );

  tl.fromTo(pega('.roda'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3 }, 1.1);
  som('risco', 0.05, 0.3);
  som('risco', 0.8, 0.2);

  // Cadeira que ainda gira um pouco, como quem acabou de levantar
  tl.fromTo(
    pega('.gira'),
    { scaleX: 1, transformOrigin: '50% 50%' },
    { scaleX: 0.72, duration: 0.9, yoyo: true, repeat: 3, ease: 'sine.inOut' },
    1.4,
  );

  // 1. A frase
  const titulo = frase(palco, 'Seu vendedor|pediu *demissão.*', {
    left: 80,
    top: 262,
    width: 940,
    fontSize: 122,
    color: '#fff',
    janela: true,
    zIndex: 4,
    '--destaque': AMBAR,
  });

  tl.from(titulo.palavras, { yPercent: 115, duration: 0.7, stagger: 0.1, ease: 'expo.out' }, 0.1);

  tl.to(
    titulo.palavras,
    { yPercent: -150, duration: 0.4, stagger: 0.04, ease: 'power3.in' },
    emCracha - 0.35,
  );

  // 2. O crachá fica pendurado no encosto
  const cracha = pega('.cracha');

  const [antigo, novo] = pega('.nome');

  tl.set(novo, { autoAlpha: 0 }, 0);
  tl.set(antigo, { autoAlpha: 0 }, emTroca);
  tl.set(novo, { autoAlpha: 1 }, emTroca);
  tl.set(cracha, { transformOrigin: '50% 0%' }, 0);

  tl.fromTo(
    cracha,
    { autoAlpha: 0, y: -260, rotation: 0 },
    { autoAlpha: 1, y: 0, duration: 0.55, ease: 'power3.in' },
    fimCracha - 1.15,
  );

  [14, -10, 6, -3, 0].forEach((rotation, i) =>
    tl.to(cracha, { rotation, duration: 0.42, ease: 'sine.inOut' }, fimCracha - 0.6 + i * 0.42),
  );

  som('soltar', fimCracha - 0.6, 0.45);

  // Aproxima no crachá
  tl.to(
    sala,
    {
      scale: 1.24,
      transformOrigin: '690px 860px',
      x: -110,
      y: -110,
      duration: 2.6,
      ease: 'sine.inOut',
    },
    emCracha,
  );

  // 3. O telefone toca ao lado da cadeira vazia
  tl.to(sala, { scale: 1, x: 90, y: 0, duration: 0.9, ease: 'expo.inOut' }, emLiga - 0.5);

  tl.fromTo(
    pega('.fone'),
    { autoAlpha: 0, y: 420 },
    { autoAlpha: 1, y: 0, duration: 0.6, ease: 'expo.out' },
    emLiga - 0.15,
  );

  tl.set(pega('.ondas path'), { autoAlpha: 0 }, 0);

  [emLiga + 0.5, emLiga + 1.9, emSilencio + 0.1, emSilencio + 1.3].forEach((t) => {
    tl.to(
      pega('.fone'),
      { rotation: 4, duration: 0.05, yoyo: true, repeat: 13, transformOrigin: '50% 100%' },
      t,
    );

    tl.set(pega('.fone'), { rotation: 0 }, t + 0.72);
    tl.to(pega('.ondas path'), { autoAlpha: 1, duration: 0.08, stagger: 0.06 }, t);
    tl.to(pega('.ondas path'), { autoAlpha: 0, duration: 0.2 }, t + 0.7);
    som('vibracao', t, 0.45);
  });

  const duvida = frase(palco, '“Ficou certo|aquele desconto?”', {
    left: 80,
    top: 262,
    width: 960,
    fontSize: 100,
    color: '#fff',
    janela: true,
    zIndex: 4,
  });
  const emDuvida = fimLiga - 1.7;

  tl.from(
    duvida.palavras,
    { yPercent: 115, duration: 0.6, stagger: 0.07, ease: 'expo.out' },
    emDuvida,
  );

  tl.to(
    duvida.palavras,
    { yPercent: -150, duration: 0.35, stagger: 0.03, ease: 'power3.in' },
    emFicha - 0.6,
  );

  // 4. A ficha guarda a conversa
  tl.to(sala, { y: 900, autoAlpha: 0, duration: 0.8, ease: 'power3.in' }, emFicha - 0.75);

  const conversa = pecas.tela(palco, 'e4-conversa', {
    moldura: 'solta',
    largura: 1000,
    altura: 960,
    x: 40,
    y: 262,
    z: 3,
    foco: 'cabecalho',
    cursor: false,
  });

  tl.fromTo(
    conversa.el,
    { y: 1700, rotation: 5 },
    { y: 0, rotation: 0, duration: 1, ease: 'expo.out' },
    emFicha - 0.25,
  );

  som('sopro_longo', emFicha - 0.3, 0.4);
  conversa.camera(emFicha + 1.4, 1.5, 'perto', { folga: 1 });

  const luz = conversa.holofote('combinado', { folga: 6, raio: 10, forca: 0.5 });

  tl.fromTo(luz, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 }, emFicha + 2.8);
  tl.to(luz, { autoAlpha: 0, duration: 0.3 }, fimFicha + 0.05);

  // 5. Os clientes mudam de mãos
  const troca = pecas.tela(palco, 'e4-troca', {
    moldura: 'solta',
    largura: 1000,
    altura: 960,
    x: 40,
    y: 262,
    z: 4,
    foco: 'inicio',
  });

  tl.fromTo(troca.el, { x: 1140 }, { x: 0, duration: 0.8, ease: 'expo.inOut' }, emTroca - 0.35);

  tl.to(conversa.el, { x: -300, duration: 0.8, ease: 'expo.inOut' }, emTroca - 0.35);
  som('sopro_curto', emTroca - 0.2, 0.4);

  const fimDaTroca = troca.tocar(emTroca + 0.35, { de: 'inicio', ate: 'fim', velocidade: 1.6 });

  som('sucesso', fimDaTroca - 0.75, 0.4);

  // 6. Outra pessoa, a mesma história
  tl.set(conversa.el, { autoAlpha: 0 }, emTroca + 0.7);
  tl.to(troca.el, { y: -1500, duration: 0.8, ease: 'expo.in' }, emFim - 0.75);

  tl.fromTo(
    sala,
    { y: 700, x: -110 },
    { y: 60, x: -110, autoAlpha: 1, duration: 1, ease: 'expo.out', immediateRender: false },
    emFim - 0.15,
  );

  tl.set(pega('.fone'), { autoAlpha: 0 }, emFim - 0.3);

  tl.fromTo(
    pega('.gira'),
    { scaleX: 0.4 },
    { scaleX: 1, duration: 1.4, ease: 'back.out(1.6)', immediateRender: false },
    emFim,
  );

  [9, -6, 3, 0].forEach((rotation, i) =>
    tl.to(cracha, { rotation, duration: 0.5, ease: 'sine.inOut' }, emFim + 0.2 + i * 0.5),
  );

  const fecho = frase(palco, 'As pessoas mudam.|A história *fica.*', {
    left: 80,
    top: 262,
    width: 940,
    fontSize: 102,
    color: '#fff',
    janela: true,
    zIndex: 4,
    '--destaque': AMBAR,
  });

  tl.from(
    fecho.palavras,
    { yPercent: 115, duration: 0.7, stagger: 0.13, ease: 'expo.out' },
    emFim + 0.05,
  );

  const assina = criar(palco, {
    classe: 'abs',
    left: 80,
    top: 1430,
    zIndex: 4,
    html: pecas.logotipo({ altura: 76, escuro: true, ponto: AMBAR }),
  });

  tl.from(assina, { autoAlpha: 0, duration: 0.7 }, fimFala - 0.1);

  // Legenda solta, sem caixa: conversa baixa. O título já diz a primeira e a última fala.
  const legendas = {
    cracha: 'Cumpriu o aviso,|agradeceu e devolveu o crachá.',
    liga: 'Na segunda,|um cliente dele liga:|',
    silencio: 'E ninguém na sala sabe.',
    ficha: 'No Matiz, a resposta|está na ficha do cliente.|O que foi combinado,|quando e por quem.',
    troca: 'Você passa os clientes|para outra pessoa,|e o histórico continua lá.',
  };

  for (const { id, t } of falas) {
    const { palavras } = vozes[id];
    let conta = 0;

    (legendas[id] ?? '').split('|').forEach((bloco) => {
      const quantas = bloco.split(' ').filter(Boolean).length;

      if (!quantas) {
        return;
      }

      const primeira = palavras[conta];
      const seguinte = palavras[conta + quantas];
      const el = criar(palco, {
        classe: 'abs txt',
        html: bloco,
        left: 80,
        top: 1376,
        width: 920,
        textAlign: 'center',
        color: '#fff',
        zIndex: 6,
        font: "500 58px/1.25 'Plus Jakarta Sans'",
        letterSpacing: '-0.02em',
      });

      conta += quantas;
      tl.set(el, { autoAlpha: 0 }, 0);
      tl.set(el, { autoAlpha: 1 }, t + primeira.ini - 0.03);

      tl.set(
        el,
        { autoAlpha: 0 },
        seguinte ? t + seguinte.ini - 0.03 : t + palavras[conta - 1].fim + 0.4,
      );
    });
  }

  return dur;
}
