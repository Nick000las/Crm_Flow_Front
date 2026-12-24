/**
 * @file Reel "Etapa boa": a tela inteira é um painel de cartelas que viram. De um lado, o que o
 * vendedor fez; do outro, o que o cliente fez. No fim, as quatro trocas viram a lista para salvar.
 */
const VOZ = { voz: 'pf_dora', velocidade: 1 };

export const config = {
  dur: 38.5,
  trilha: {
    estilo: 'lofi_manha',
    bpm: 88,
    semente: 30,
    volume: 0.55,
    secoes: [
      { ate: 5.2, energia: 0.25 },
      { ate: 9.4, energia: 0.45 },
      { ate: 23.6, energia: 0.8 },
      { ate: 33, energia: 0.45 },
      { ate: 38.5, energia: 0.75 },
    ],
  },
  narracao: [
    { id: 'quem', texto: 'Proposta enviada. Quem fez isso? Você.', ...VOZ },
    { id: 'cliente', texto: 'E o cliente, fez o quê?', ...VOZ },
    { id: 'regra', texto: 'Etapa boa conta o que o cliente fez. É aí que a venda anda.', ...VOZ },
    { id: 't1', texto: 'Ligação feita? Troque por: contou o que precisa.', ...VOZ },
    { id: 't2', texto: 'Amostra enviada? Testou a amostra.', ...VOZ },
    { id: 't3', texto: 'Proposta enviada? Respondeu à proposta.', ...VOZ },
    { id: 't4', texto: 'Follow-up feito? Marcou a decisão.', ...VOZ },
    { id: 'teste', texto: 'Para testar, comece a frase com: o cliente.', ...VOZ },
    { id: 'ruim', texto: 'O cliente proposta enviada. Não fecha.', ...VOZ },
    { id: 'bom', texto: 'O cliente respondeu à proposta. Essa fica.', ...VOZ },
    { id: 'salve', texto: 'Salve antes de escolher as etapas do seu funil.', ...VOZ },
  ],
};

const TINTA = '#0f1b33';
const VIOLETA = '#7a5af8';
const ALTURA = 188;
const NEVOA = '#f4f6fa';
const LETRA = "'Plus Jakarta Sans'";
const TROCAS = [
  { antes: ['Ligação', 'feita'], depois: ['Contou o', 'que precisa'] },
  { antes: ['Amostra', 'enviada'], depois: ['Testou', 'a amostra'] },
  { antes: ['Proposta', 'enviada'], depois: ['Respondeu', 'à proposta'] },
  { antes: ['Follow-up', 'feito'], depois: ['Marcou', 'a decisão'] },
];

export function montar({ palco, tl, pecas, som, falar, falas, vozes }) {
  const { criar, frase } = pecas;
  const palavraEm = (id, trecho) => {
    const fala = falas.find((f) => f.id === id);
    const achada = vozes[id].palavras.find((p) => p.texto.toLowerCase().startsWith(trecho));

    return fala.t + (achada?.ini ?? 0);
  };

  /** Uma face da cartela: duas linhas, uma em cada metade, com a dobra no meio. */
  function metade(pai, { L, A, topo, linhas, fundo, tamanho, cor = '#fff', margem }) {
    const m = criar(pai, {
      classe: 'abs',
      left: 0,
      top: topo ? 0 : A / 2,
      width: L,
      height: A / 2,
      overflow: 'hidden',
      background: fundo,
      transformOrigin: topo ? '50% 100%' : '50% 0%',
      backfaceVisibility: 'hidden',
    });

    if (linhas.length === 1) {
      criar(m, {
        classe: 'abs txt',
        html: linhas[0],
        left: margem,
        top: topo ? 0 : -A / 2,
        height: A,
        lineHeight: `${A}px`,
        whiteSpace: 'nowrap',
        font: `600 ${tamanho}px/${A}px ${LETRA}`,
        letterSpacing: '-0.035em',
        color: cor,
      });
    } else {
      criar(m, {
        classe: 'abs txt',
        html: linhas[topo ? 0 : 1],
        left: margem,
        [topo ? 'bottom' : 'top']: tamanho * 0.12,
        whiteSpace: 'nowrap',
        font: `600 ${tamanho}px/1.12 ${LETRA}`,
        letterSpacing: '-0.035em',
        color: cor,
      });
    }

    criar(m, {
      classe: 'abs sombra',
      left: 0,
      top: 0,
      width: L,
      height: A / 2,
      background: '#070e1f',
      opacity: 0,
    });

    return m;
  }

  /** Cartela com várias faces; `virar(i, t)` dobra a metade de cima sobre a de baixo. */
  function cartela(pai, { x, y, L, A, raio = 0, faces, margem }) {
    const el = criar(pai, {
      classe: 'abs',
      left: x,
      top: y,
      width: L,
      height: A,
      borderRadius: raio,
      overflow: 'hidden',
      perspective: `${A * 2.2}px`,
      background: TINTA,
    });
    const pares = faces.map((face, i) => {
      const cima = metade(el, { L, A, margem, ...face, topo: true });
      const baixo = metade(el, { L, A, margem, ...face, topo: false });

      cima.style.zIndex = faces.length - i;
      baixo.style.zIndex = i + 1;

      if (i) {
        tl.set(baixo, { rotationX: 90 }, 0);
      }

      return { cima, baixo };
    });

    // Na cartela de uma linha só, a dobra aparece nos eixos das pontas e não risca a palavra.
    const eixos = raio ? [{ left: 0 }, { left: L - 20 }] : [{ left: 0, width: L }];

    for (const eixo of eixos) {
      criar(el, {
        classe: 'abs',
        top: A / 2 - (raio ? 22 : 4),
        width: 20,
        height: raio ? 44 : 8,
        borderRadius: raio ? 6 : 0,
        background: 'rgb(7 14 31 / 45%)',
        zIndex: 20,
        ...eixo,
      });
    }

    return {
      el,
      virar(i, t, dur = 0.42) {
        const de = pares[i - 1];
        const para = pares[i];

        tl.to(de.cima, { rotationX: -90, duration: dur * 0.45, ease: 'power2.in' }, t);
        tl.set(de.cima, { autoAlpha: 0 }, t + dur * 0.45);

        tl.fromTo(
          para.cima.querySelector('.sombra'),
          { opacity: 0.55 },
          { opacity: 0, duration: dur * 0.6, ease: 'power1.out', immediateRender: false },
          t,
        );

        tl.to(
          de.baixo.querySelector('.sombra'),
          { opacity: 0.6, duration: dur * 0.45, ease: 'power2.in' },
          t + dur * 0.4,
        );

        tl.to(
          para.baixo,
          { rotationX: 0, duration: dur * 0.6, ease: 'bounce.out' },
          t + dur * 0.45,
        );

        som('virada_pagina', t, 0.45);
        som('batida_madeira', t + dur * 0.7, 0.4);
      },
    };
  }

  const cheia = (faces) =>
    cartela(palco, {
      x: 0,
      y: 0,
      L: 1080,
      A: 1720,
      margem: 72,
      faces: faces.map((face) => ({ tamanho: 178, fundo: TINTA, ...face })),
    });

  palco.style.background = TINTA;
  criar(palco, { tag: 'style', html: '#palco .titulo, #palco .txt { word-spacing: 0.08em }' });

  // As falas primeiro: elas é que dão o tempo.
  const fQuem = falar('quem', 0.55);
  const fCliente = falar('cliente', fQuem + 0.2);
  const inicioRegra = fCliente + 0.55;
  const fRegra = falar('regra', inicioRegra);
  let t = fRegra + 0.45;
  const inicios = ['t1', 't2', 't3', 't4'].map((id) => {
    const inicio = t;

    t = falar(id, inicio + 0.1) + 0.75;

    return inicio;
  });
  const inicioTeste = t + 0.05;
  const fTeste = falar('teste', inicioTeste + 0.2);
  const inicioRuim = fTeste + 0.3;
  const fRuim = falar('ruim', inicioRuim);
  const inicioBom = fRuim + 0.35;
  const fBom = falar('bom', inicioBom);
  const inicioLista = fBom + 0.75;

  falar('salve', inicioLista + 1.2);

  const dur = Math.ceil((inicioLista + 5.4) * 2) / 2;

  // 1. A cartela que todo mundo tem no funil
  const primeira = cheia([
    { linhas: ['Etapa', 'do funil'], fundo: NEVOA, cor: TINTA },
    { linhas: TROCAS[2].antes },
    { linhas: ['', ''], fundo: VIOLETA },
  ]);

  const pe = criar(palco, {
    classe: 'abs',
    left: 0,
    top: 1720,
    width: 1080,
    height: 200,
    background: TINTA,
  });

  primeira.virar(1, 0.3, 0.5);
  tl.from(pe, { background: NEVOA, duration: 0.14 }, 0.5);

  const autor = (texto, { alvo = palco, cor = '#fff', left = 76 } = {}) =>
    frase(alvo, texto, {
      left,
      top: 1130,
      width: 940,
      fontSize: 86,
      whiteSpace: 'nowrap',
      color: cor,
      janela: true,
      zIndex: 30,
      '--destaque': '#b9a8ff',
    });
  const pergunta = autor('Quem fez isso?');
  const resposta = autor('Quem fez isso? *Você.*');
  const tVoce = palavraEm('quem', 'você');

  tl.from(
    pergunta.palavras,
    { yPercent: 150, duration: 0.5, stagger: 0.06, ease: 'expo.out' },
    palavraEm('quem', 'quem') - 0.1,
  );

  tl.set(resposta.el, { autoAlpha: 0 }, 0);
  tl.set(resposta.el, { autoAlpha: 1 }, tVoce - 0.08);
  tl.set(pergunta.el, { autoAlpha: 0 }, tVoce - 0.08);

  tl.from(
    resposta.palavras.at(-1),
    { yPercent: 150, duration: 0.45, ease: 'expo.out' },
    tVoce - 0.08,
  );

  const viraCliente = fQuem + 0.1;

  tl.to(
    resposta.palavras,
    { yPercent: -150, duration: 0.25, stagger: 0.02, ease: 'power3.in' },
    viraCliente - 0.12,
  );

  primeira.virar(2, viraCliente, 0.5);
  tl.to(pe, { background: VIOLETA, duration: 0.14 }, viraCliente + 0.24);

  const vazia = frase(palco, 'E o cliente,|fez o quê?', {
    left: 72,
    top: 652,
    width: 940,
    fontSize: 160,
    lineHeight: 1.3,
    color: '#fff',
    janela: true,
    zIndex: 30,
  });

  tl.from(
    vazia.palavras,
    { yPercent: 150, duration: 0.5, stagger: 0.08, ease: 'expo.out' },
    viraCliente + 0.28,
  );

  // 2. A regra, em papel claro que sobe por cima
  const claro = criar(palco, { classe: 'camada', background: NEVOA, zIndex: 40 });

  tl.fromTo(
    claro,
    { yPercent: 100 },
    { yPercent: 0, duration: 0.6, ease: 'expo.inOut' },
    inicioRegra - 0.4,
  );

  som('sopro_curto', inicioRegra - 0.4, 0.45);

  const regra = frase(claro, 'Etapa boa|conta o que|o *cliente* fez.', {
    left: 72,
    top: 470,
    width: 940,
    fontSize: 150,
    janela: true,
    '--destaque': VIOLETA,
  });
  const anda = frase(claro, 'É aí que a venda anda.', {
    left: 78,
    top: 1060,
    width: 900,
    fontSize: 68,
    fontWeight: 500,
    color: '#3b4a63',
    janela: true,
  });

  tl.from(
    regra.palavras,
    { yPercent: 150, duration: 0.6, stagger: 0.1, ease: 'expo.out' },
    inicioRegra - 0.05,
  );

  tl.from(
    anda.palavras,
    { yPercent: 150, duration: 0.5, stagger: 0.05, ease: 'expo.out' },
    palavraEm('regra', 'é') - 0.05,
  );

  // 3. Quatro trocas: a esteira de cartelas corre para cima, cada uma vira na fala
  const esteira = criar(palco, { classe: 'abs', left: 0, top: 0, width: 1080, zIndex: 45 });
  const PASSO = 1920;

  tl.set(esteira, { y: PASSO }, 0);

  TROCAS.forEach((troca, i) => {
    const id = `t${i + 1}`;
    const posto = criar(esteira, {
      classe: 'abs',
      left: 0,
      top: i * PASSO,
      width: 1080,
      height: 1920,
      background: TINTA,
      overflow: 'hidden',
    });
    const tamanho = [156, 178, 170, 178][i];
    const c = cartela(posto, {
      x: 0,
      y: 0,
      L: 1080,
      A: 1720,
      margem: 72,
      faces: [
        { linhas: troca.antes, fundo: TINTA, tamanho: 178 },
        { linhas: troca.depois, fundo: VIOLETA, tamanho },
      ],
    });
    const base = criar(posto, {
      classe: 'abs',
      left: 0,
      top: 1720,
      width: 1080,
      height: 200,
      background: TINTA,
    });
    const palavras = vozes[id].palavras;
    const corte = palavras.findIndex((p) => p.texto.includes('?')) + 1;
    const comeca = palavras[id === 't1' ? corte + 2 : corte]?.ini ?? 1;
    const vira = falas.find((f) => f.id === id).t + comeca - 0.12;

    c.virar(1, vira, 0.44);
    tl.to(base, { background: VIOLETA, duration: 0.2 }, vira + 0.2);

    const etiqueta = (texto, classe) =>
      frase(posto, texto, {
        left: 78,
        top: 420,
        width: 700,
        fontSize: 60,
        fontWeight: 500,
        color: classe,
        janela: true,
        zIndex: 30,
      });
    const voce = etiqueta('Você fez:', '#c3cbdb');
    const cliente = etiqueta('O cliente fez:', '#ffffff');

    tl.to(voce.palavras, { yPercent: -150, duration: 0.18, ease: 'power2.in' }, vira - 0.05);
    tl.from(cliente.palavras, { yPercent: 150, duration: 0.4, ease: 'expo.out' }, vira + 0.16);

    const conta = criar(posto, { classe: 'abs', left: 78, top: 1330, zIndex: 30 });

    Object.assign(conta.style, { display: 'flex', gap: '18px' });

    for (let n = 0; n < 4; n += 1) {
      const traco = criar(conta, {
        width: 120,
        height: 14,
        borderRadius: 7,
        background: n < i ? '#ffffff' : 'rgb(255 255 255 / 26%)',
      });

      if (n === i) {
        tl.to(traco, { background: '#ffffff', duration: 0.15 }, vira + 0.2);
      }
    }

    tl.to(
      esteira,
      { y: -i * PASSO, duration: i ? 0.5 : 0.6, ease: 'expo.inOut' },
      inicios[i] - 0.32,
    );

    som('sopro_curto', inicios[i] - 0.32, 0.35);
  });

  // 4. O teste: "O cliente" fica, o resto da frase gira
  const teste = criar(palco, { classe: 'camada', background: NEVOA, zIndex: 50 });

  tl.fromTo(
    teste,
    { yPercent: 100 },
    { yPercent: 0, duration: 0.6, ease: 'expo.inOut' },
    inicioTeste - 0.35,
  );

  som('sopro_longo', inicioTeste - 0.35, 0.35);

  const chamada = frase(teste, 'Para testar,|comece com:', {
    left: 78,
    top: 450,
    width: 900,
    fontSize: 88,
    fontWeight: 500,
    color: '#3b4a63',
    janela: true,
  });
  const sujeito = frase(teste, 'O cliente', {
    left: 72,
    top: 690,
    width: 940,
    fontSize: 200,
    janela: true,
  });
  const tSujeito = palavraEm('teste', 'cliente') - 0.25;

  tl.from(
    chamada.palavras,
    { yPercent: 150, duration: 0.5, stagger: 0.05, ease: 'expo.out' },
    inicioTeste + 0.1,
  );

  tl.from(
    sujeito.palavras,
    { yPercent: 150, duration: 0.6, stagger: 0.08, ease: 'expo.out' },
    tSujeito,
  );

  const vaga = cartela(teste, {
    x: 60,
    y: 960,
    L: 960,
    A: ALTURA,
    raio: 34,
    margem: 44,
    faces: [
      { linhas: [''], fundo: '#dfe4ee', tamanho: 86 },
      { linhas: ['proposta enviada'], fundo: TINTA, tamanho: 86 },
      { linhas: ['respondeu à proposta'], fundo: VIOLETA, tamanho: 86 },
    ],
  });

  tl.from(
    vaga.el,
    { scaleX: 0, transformOrigin: '0 50%', duration: 0.5, ease: 'expo.out' },
    tSujeito + 0.2,
  );

  const tRuim = palavraEm('ruim', 'proposta') - 0.15;
  const tBom = palavraEm('bom', 'respondeu') - 0.15;
  const tNao = palavraEm('ruim', 'não');
  const tEssa = palavraEm('bom', 'essa');

  vaga.virar(1, tRuim, 0.4);
  vaga.virar(2, tBom, 0.4);

  const risco = pecas.traco(teste, 'M 92 1062 C 300 1040, 560 1074, 850 1048', {
    cor: '#f2665c',
    espessura: 14,
    z: 30,
  });

  tl.to(risco, { strokeDashoffset: 0, duration: 0.3, ease: 'power2.out' }, tNao - 0.05);
  tl.to(risco, { opacity: 0, duration: 0.1 }, tBom - 0.05);
  tl.to(vaga.el, { x: 14, duration: 0.05, yoyo: true, repeat: 5, ease: 'sine.inOut' }, tNao);
  som('risco', tNao - 0.05, 0.45);

  const nota = (texto) =>
    frase(teste, texto, {
      left: 78,
      top: 1210,
      width: 880,
      fontSize: 96,
      janela: true,
      '--destaque': VIOLETA,
    });
  const naoFecha = nota('Não fecha.');
  const essaFica = nota('*Essa fica.*');

  tl.from(
    naoFecha.palavras,
    { yPercent: 150, duration: 0.4, stagger: 0.06, ease: 'expo.out' },
    tNao,
  );

  tl.to(naoFecha.palavras, { yPercent: -150, duration: 0.25, ease: 'power3.in' }, tBom - 0.25);

  tl.from(
    essaFica.palavras,
    { yPercent: 150, duration: 0.45, stagger: 0.06, ease: 'expo.out' },
    tEssa,
  );

  som('plim', tEssa, 0.4);

  // 5. A lista para salvar: o mesmo "O cliente" sobe e as quatro cartelas viram embaixo dele
  tl.to(
    [...chamada.palavras, ...essaFica.palavras],
    { yPercent: -150, duration: 0.3, stagger: 0.02, ease: 'power3.in' },
    inicioLista - 0.1,
  );

  tl.to(
    sujeito.el,
    { y: -432, scale: 0.84, transformOrigin: '0 0', duration: 0.7, ease: 'expo.inOut' },
    inicioLista,
  );

  const TOPO = 474;
  const linha = (i) => TOPO + i * (ALTURA + 14);

  tl.to(vaga.el, { y: linha(2) - 960, duration: 0.7, ease: 'expo.inOut' }, inicioLista);

  TROCAS.forEach((troca, i) => {
    if (i === 2) {
      return;
    }

    const c = cartela(teste, {
      x: 60,
      y: linha(i),
      L: 960,
      A: ALTURA,
      raio: 34,
      margem: 44,
      faces: [
        { linhas: [troca.antes.join(' ').toLowerCase()], fundo: TINTA, tamanho: 86 },
        { linhas: [troca.depois.join(' ').toLowerCase()], fundo: VIOLETA, tamanho: 86 },
      ],
    });
    const chega = inicioLista + 0.25 + i * 0.08;

    tl.from(c.el, { x: 1080, duration: 0.6, ease: 'expo.out' }, chega);
    c.virar(1, inicioLista + 1 + i * 0.16, 0.38);
  });

  const salve = frase(teste, 'Salve antes de escolher|as etapas do seu funil.', {
    left: 66,
    top: 1312,
    width: 940,
    fontSize: 74,
    janela: true,
  });

  tl.from(
    salve.palavras,
    { yPercent: 150, duration: 0.55, stagger: 0.05, ease: 'expo.out' },
    inicioLista + 1.8,
  );

  return dur;
}
