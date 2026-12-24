/**
 * @file Reel "A planilha que ninguém atualiza": a planilha envelhece célula por célula até virar uma
 * pilha de cópias; as mesmas linhas se soltam, viram negócios e caem no quadro de verdade.
 */
export const config = {
  dur: 32,
  tomadas: ['e1-02-quadro'],
  trilha: {
    estilo: 'pop_solar',
    bpm: 112,
    semente: 12,
    volume: 0.7,
    secoes: [
      { ate: 10, energia: 0.3 },
      { ate: 13.4, energia: 0.45 },
      { ate: 14.2, corte: true },
      { ate: 24, energia: 0.8 },
      { ate: 32, energia: 0.55 },
    ],
  },
  narracao: [
    { id: 'certa', texto: 'Esta planilha está certa.', voz: 'pf_dora', velocidade: 1 },
    { id: 'atras', texto: 'De três semanas atrás.', voz: 'pf_dora', velocidade: 0.95 },
    { id: 'desconto', texto: 'Um cliente pediu desconto.', voz: 'pf_dora', velocidade: 1.05 },
    { id: 'sumiu', texto: 'Outro sumiu.', voz: 'pf_dora', velocidade: 1 },
    { id: 'ok', texto: 'E alguém escreveu ok.', voz: 'pf_dora', velocidade: 1 },
    {
      id: 'quem',
      texto: 'Quem está negociando? Quem parou? Só perguntando de um em um.',
      voz: 'pf_dora',
      velocidade: 1.05,
    },
    {
      id: 'linha',
      texto: 'No Matiz, cada linha vira um negócio. E cada negócio fica em uma etapa.',
      voz: 'pf_dora',
      velocidade: 1.05,
    },
    {
      id: 'andou',
      texto: 'A conversa andou? Você arrasta. E a equipe vê o mesmo quadro.',
      voz: 'pf_dora',
      velocidade: 1.05,
    },
    {
      id: 'mande',
      texto: 'Mande para quem cuida dessa planilha.',
      voz: 'pf_dora',
      velocidade: 1,
    },
  ],
};

const COLUNAS = [
  { largura: 76 },
  { titulo: 'Cliente', largura: 440 },
  { titulo: 'Valor', largura: 226 },
  { titulo: 'Situação', largura: 420 },
  { titulo: 'Próximo passo', largura: 460 },
];
const LINHAS = [
  ['Gustavo Leal', '126.000', 'negociando', 'ligar na segunda'],
  ['Beatriz Fontes', '24.500', 'negociando', 'fechar até sexta'],
  ['Leandro Vidal', '67.800', 'negociando', 'visita marcada'],
  ['César Pinheiro', '18.900', 'proposta', 'esperar resposta'],
  ['Juliana Prates', '36.700', 'proposta', 'mandar amostra'],
  ['Fernanda Rios', '97.500', 'fechando', 'enviar contrato'],
  ['Ricardo Amaral', '88.400', 'proposta', 'ligar na quinta'],
  ['Mônica Serrano', '12.700', 'negociando', 'confirmar data'],
  ['Tatiane Moreira', '45.200', 'fechando', 'enviar contrato'],
  ['Thiago Moura', '31.500', 'primeira conversa', 'mandar proposta'],
  ['Patrícia Lemos', '23.800', 'primeira conversa', 'marcar visita'],
  ['Luciana Brandão', '54.800', 'negociando', 'ligar na terça'],
  ['Fábio Nogueira', '56.200', 'primeira conversa', 'marcar visita'],
  ['Igor Sampaio', '38.900', 'primeira conversa', 'mandar proposta'],
];
/** O que o tempo fez com as células: [linha, coluna, texto novo]. */
const RABISCOS = [
  [1, 2, 'pediu desconto??'],
  [3, 2, 'sumiu'],
  [5, 2, 'ok'],
  [0, 3, 'ligou? qual segunda?'],
  [2, 2, 'ver com Rafael?'],
  [4, 1, '36 ou 34?'],
  [6, 2, 'ok??'],
  [7, 1, 'confirmar'],
  [8, 2, 'acho que fechou'],
  [9, 2, '(ver a outra aba)'],
  [10, 1, '???'],
  [11, 2, 'ligar seg'],
];
/** As linhas que voam para o quadro, na ordem dos cartões gravados. */
/** Altura livre acima do quadro: a legenda mora ali e não cobre a tela. */
const FAIXA = 400;
const CARTOES = [
  ['Gustavo Leal', '126.000'],
  ['Mônica Serrano', '12.700'],
  ['Luciana Brandão', '54.800'],
];
const TOPO = 470;
const ALTURA = 112;
const LARGURA = COLUNAS.reduce((soma, { largura }) => soma + largura, 0);
const xDa = (coluna) => COLUNAS.slice(0, coluna).reduce((soma, { largura }) => soma + largura, 0);

const TEMPO = 60 / 112;
const batida = (t) => Math.ceil(t / TEMPO - 0.05) * TEMPO;

function folha(pecas, pai) {
  const { criar } = pecas;
  const el = criar(pai, {
    classe: 'abs',
    left: 0,
    top: 0,
    width: LARGURA,
    height: TOPO + ALTURA * (LINHAS.length + 1) + 90,
    background: '#ffffff',
    transformOrigin: '0 0',
    isolation: 'isolate',
  });
  const celulas = {};
  const celula = (linha, coluna, texto, extra = {}) =>
    criar(el, {
      classe: 'abs',
      html: texto,
      left: xDa(coluna),
      top: TOPO + ALTURA * (linha + 1),
      width: COLUNAS[coluna].largura,
      height: ALTURA,
      padding: '0 22px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: coluna === 2 ? 'flex-end' : 'flex-start',
      borderRight: '2px solid rgb(15 27 51 / 13%)',
      borderBottom: '2px solid rgb(15 27 51 / 13%)',
      font: "500 42px 'Inter'",
      letterSpacing: '-0.02em',
      whiteSpace: 'nowrap',
      ...extra,
    });

  COLUNAS.forEach(({ titulo }, coluna) => {
    if (titulo) {
      celula(-1, coluna, titulo, {
        font: "600 38px 'Inter'",
        background: 'rgb(15 27 51 / 6%)',
        justifyContent: coluna === 2 ? 'flex-end' : 'flex-start',
      });
    }
  });

  LINHAS.forEach((valores, linha) => {
    celula(linha, 0, String(linha + 2), {
      font: "500 32px 'Inter'",
      color: '#3b4a63',
      background: 'rgb(15 27 51 / 6%)',
      justifyContent: 'center',
      padding: 0,
    });

    valores.forEach((texto, i) => {
      celulas[`${linha}-${i}`] = celula(linha, i + 1, texto);
    });
  });

  return { el, celulas };
}

export function montar(ctx) {
  const { palco, tl, pecas, som, aoQuadro, vozes } = ctx;
  const { criar, frase } = pecas;
  const { falar } = ctx;

  palco.style.background = '#0f1b33';

  // A mesa e a câmera: `cam` guarda o ponto do mundo que fica no centro da tela
  const mundo = criar(palco, { classe: 'abs', left: 0, top: 0, transformOrigin: '0 0' });
  const cam = { x: 540, y: 706, z: 1, r: 0 };

  aoQuadro(() => {
    mundo.style.transform = `translate(540px, 960px) rotate(${cam.r}deg) scale(${cam.z}) translate(${-cam.x}px, ${-cam.y}px)`;
  });

  const { el: planilha, celulas } = folha(pecas, mundo);

  // Cabeçalho das colunas, acima da célula mesclada
  const alto = criar(planilha, {
    classe: 'abs',
    left: 0,
    top: -500,
    width: LARGURA,
    height: 502,
    background: 'inherit',
    borderBottom: '2px solid rgb(15 27 51 / 13%)',
  });

  ['', 'A', 'B', 'C', 'D'].forEach((letra, i) =>
    criar(alto, {
      classe: 'abs',
      html: letra,
      left: xDa(i),
      bottom: 0,
      width: COLUNAS[i].largura,
      height: 74,
      display: 'grid',
      placeItems: 'center',
      background: 'rgb(15 27 51 / 6%)',
      borderRight: '2px solid rgb(15 27 51 / 13%)',
      borderTop: '2px solid rgb(15 27 51 / 13%)',
      font: "500 34px 'Inter'",
      color: '#3b4a63',
    }),
  );

  const faixa = criar(planilha, {
    classe: 'abs',
    left: xDa(1),
    top: 0,
    width: 1004,
    height: TOPO,
    border: '7px solid #2d5bff',
    zIndex: 2,
  });

  criar(faixa, {
    classe: 'abs',
    right: -15,
    bottom: -15,
    width: 24,
    height: 24,
    background: '#2d5bff',
    border: '4px solid #fff',
  });

  // 1. A planilha está certa. De três semanas atrás.
  const opcoesTitulo = { left: 44, top: 104, width: 900, fontSize: 116, janela: true };
  const certa = frase(faixa, 'Esta planilha|está certa.', opcoesTitulo);
  const atras = frase(faixa, 'De três|semanas atrás.', opcoesTitulo);

  tl.from(certa.palavras, { yPercent: 115, duration: 0.5, stagger: 0.07, ease: 'expo.out' }, 0);
  tl.fromTo(cam, { z: 1.09, y: 690 }, { z: 1, y: 706, duration: 3.4, ease: 'power2.out' }, 0);
  som('sopro_curto', 0, 0.4);

  const fimCerta = falar('certa', 0.15);
  const tAtras = batida(fimCerta + 0.3);

  tl.to(
    certa.palavras,
    { yPercent: -150, duration: 0.3, stagger: 0.025, ease: 'power3.in' },
    tAtras - 0.32,
  );

  tl.from(
    atras.palavras,
    { yPercent: 115, duration: 0.5, stagger: 0.06, ease: 'expo.out' },
    tAtras,
  );

  tl.to(planilha, { background: '#f4dca0', duration: 1.1, ease: 'power2.inOut' }, tAtras);
  som('risco', tAtras, 0.35);

  const fimAtras = falar('atras', tAtras);

  // 2. O que aconteceu depois não entrou direito nas células
  const rabiscar = (indice, t, forte = false) => {
    const [linha, coluna, texto] = RABISCOS[indice];
    const alvo = celulas[`${linha}-${coluna}`];
    const giro = ((indice * 7) % 5) - 2;
    const nota = criar(planilha, {
      classe: 'abs',
      html: texto,
      left: xDa(coluna + 1) - 6,
      top: TOPO + ALTURA * (linha + 1) - 6,
      height: ALTURA + 12,
      minWidth: COLUNAS[coluna + 1].largura + 12,
      padding: '0 28px',
      display: 'flex',
      alignItems: 'center',
      background: forte ? '#f5a623' : '#fbe3ae',
      border: `3px solid ${forte ? '#f5a623' : '#d9a441'}`,
      font: "600 46px 'Inter'",
      letterSpacing: '-0.02em',
      whiteSpace: 'nowrap',
      rotate: `${giro * 0.7}deg`,
      zIndex: forte ? 4 : 3,
    });

    tl.set(alvo, { opacity: 0.25 }, t);
    tl.from(nota, { scale: 0, duration: 0.28, ease: 'back.out(1.7)' }, t);
  };
  const foco = (linha, coluna, meio) => ({
    x: xDa(coluna + 1) + meio,
    y: TOPO + ALTURA * (linha + 1.5) + 24,
  });

  [3, 4, 5, 6, 7, 8, 9, 10, 11].forEach((indice, i) => {
    const t = tAtras + 0.5 + i * TEMPO * 0.25;

    rabiscar(indice, t);
    som('tecla', t, 0.25);
  });

  let t = batida(fimAtras + 0.25);
  const closes = [
    ['desconto', 0, 2.05, 206],
    ['sumiu', 1, 3.4, 120],
    ['ok', 2, 5, 72],
  ];

  closes.forEach(([id, indice, zoom, meio], i) => {
    const [linha, coluna] = RABISCOS[indice];

    tl.to(
      cam,
      {
        ...foco(linha, coluna, meio),
        z: zoom,
        r: [-3, 2.5, -2][i],
        duration: 0.42,
        ease: 'expo.inOut',
      },
      t - 0.3,
    );

    rabiscar(indice, t + 0.12, true);
    som('sopro_curto', t - 0.3, 0.35);
    som('impacto_macio', t + 0.12, 0.4);
    t = batida(falar(id, t) + 0.12);
  });

  // 3. As cópias se empilham
  const tPilha = t;

  tl.to(
    cam,
    { x: LARGURA / 2, y: 240, z: 0.62, r: 5, duration: 0.6, ease: 'expo.inOut' },
    tPilha - 0.35,
  );

  tl.set([faixa, alto], { autoAlpha: 0 }, tPilha - 0.1);

  ['Vendas (2)', 'Vendas FINAL', 'Vendas FINAL nova'].forEach((nome, i) => {
    const copia = folha(pecas, mundo);

    copia.el.style.boxShadow = '0 -10px 60px rgb(15 27 51 / 35%)';

    criar(copia.el, {
      classe: 'abs',
      html: nome,
      left: 60 + i * 210,
      top: TOPO - 112,
      height: 124,
      padding: '0 44px',
      display: 'flex',
      alignItems: 'center',
      borderRadius: '26px 26px 0 0',
      background: '#f5a623',
      font: "600 72px 'Inter'",
      letterSpacing: '-0.03em',
      whiteSpace: 'nowrap',
    });

    const quando = tPilha + TEMPO * (1 + i * 2);

    copia.el.style.background = `linear-gradient(transparent ${TOPO}px, ${['#f4dca0', '#f1d389', '#edc870'][i]} ${TOPO}px)`;
    copia.el.style.boxShadow = 'none';

    tl.fromTo(
      copia.el,
      { x: 300, y: 2600, rotation: 22 },
      {
        x: [-60, 90, -30][i],
        y: 170 + i * 190,
        rotation: [-9, 4, -5][i],
        duration: 0.45,
        ease: 'power4.out',
      },
      quando - 0.1,
    );

    som('papel', quando - 0.05, 0.5);
  });

  const perguntas = ['Quem está|negociando?', 'Quem parou?', 'Só perguntando|de um em um.'].map(
    (texto) =>
      frase(palco, texto, {
        left: 80,
        top: 270,
        width: 920,
        fontSize: 124,
        color: '#fff',
        janela: true,
        zIndex: 5,
      }),
  );
  const fimQuem = falar('quem', tPilha + 0.1);
  const tempos = [0, 3, 5].map((n) => tPilha + 0.1 + vozes.quem.palavras[n].ini);

  perguntas.forEach(({ palavras }, i) => {
    tl.from(
      palavras,
      { yPercent: 115, duration: 0.45, stagger: 0.05, ease: 'expo.out' },
      tempos[i] - 0.05,
    );

    const sai = tempos[i + 1] ?? fimQuem + 0.35;

    tl.to(
      palavras,
      { yPercent: -150, duration: 0.25, stagger: 0.02, ease: 'power3.in' },
      sai - 0.3,
    );
  });

  // 4. As linhas se soltam da pilha e viram negócios no quadro de verdade
  const tLinha = batida(fimQuem + 0.3);
  const fundo = criar(palco, { classe: 'camada', background: '#f4f6fa', zIndex: 1 });

  tl.fromTo(
    fundo,
    { clipPath: 'inset(100% 0 0 0)' },
    { clipPath: 'inset(0% 0 0 0)', duration: 0.6, ease: 'expo.inOut' },
    tLinha - 0.1,
  );

  som('sopro_longo', tLinha - 0.1, 0.5);

  const quadro = pecas.tela(palco, 'e1-02-quadro', {
    moldura: 'crua',
    largura: 1080,
    altura: 1920 - FAIXA,
    x: 0,
    y: FAIXA,
    z: 2,
    foco: 'coluna',
  });

  // O quadro nasce da faixa da legenda, sem corte seco no meio de um botão
  criar(quadro.el, {
    classe: 'abs',
    left: 0,
    top: 0,
    width: 1080,
    height: 110,
    background: 'linear-gradient(#f4f6fa 12%, rgb(244 246 250 / 0%))',
    zIndex: 5,
  });

  const fimLinha = falar('linha', tLinha + 0.1);
  const tVira = tLinha + 0.1 + vozes.linha.palavras[4].ini;
  const { zoom, cx, cy } = quadro.estado;

  tl.set(quadro.el, { autoAlpha: 0 }, 0);

  CARTOES.forEach(([nome, valor], i) => {
    const fita = criar(palco, {
      classe: 'abs',
      left: 60,
      top: 700 + i * 190,
      width: 960,
      height: 150,
      background: '#fff',
      borderRadius: 6,
      border: '3px solid #d9a441',
      zIndex: 3,
    });
    const estilo = {
      classe: 'abs',
      top: 0,
      height: 144,
      display: 'flex',
      alignItems: 'center',
      font: "600 56px 'Inter'",
      letterSpacing: '-0.03em',
      whiteSpace: 'nowrap',
    };
    const rotulo = criar(fita, { ...estilo, html: nome, left: 40 });
    const preco = criar(fita, { ...estilo, html: valor, right: 40, color: '#3b4a63' });
    const alvo = quadro.marca(`cartao${i}`);
    const chega = tVira + i * TEMPO * 0.5;

    tl.set(fita, { autoAlpha: 0 }, 0);
    tl.set(fita, { autoAlpha: 1 }, tLinha + 0.1);

    tl.fromTo(
      fita,
      { x: i % 2 ? 1100 : -1100, rotation: i % 2 ? 9 : -9 },
      { x: 0, rotation: 0, duration: 0.55, ease: 'expo.out' },
      tLinha + 0.12 + i * 0.09,
    );

    som('papel', tLinha + 0.15 + i * 0.09, 0.3);

    tl.to(
      fita,
      {
        left: 540 + (alvo.x - cx) * zoom,
        top: FAIXA + (1920 - FAIXA) / 2 + (alvo.y - cy) * zoom,
        width: alvo.w * zoom,
        height: alvo.h * zoom,
        borderRadius: 28,
        borderColor: '#dfe4ee',
        duration: 0.5,
        ease: 'back.out(1.2)',
      },
      chega,
    );

    tl.to(rotulo, { fontSize: 36, height: 90, duration: 0.5, ease: 'expo.out' }, chega);

    tl.to(
      preco,
      { fontSize: 36, height: alvo.h * zoom * 1.4, duration: 0.5, ease: 'expo.out' },
      chega,
    );

    tl.to(fita, { autoAlpha: 0, duration: 0.3 }, tVira + 1.5 + i * 0.05);
    som('soltar', chega + 0.2, 0.45);
  });

  tl.fromTo(quadro.el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 }, tVira + 0.9);

  // 5. Um arraste registra o avanço
  const tAndou = batida(Math.max(fimLinha + 0.2, tVira + 2.2));

  quadro.camera(tAndou - 0.5, 0.8, 'origem', { folga: 1.12 });
  quadro.tocar(tAndou - 0.2, { de: 0, ate: 'solto', velocidade: 1 });

  const pega = tAndou - 0.2 + quadro.dados.cliques[0];
  const solta = tAndou - 0.2 + quadro.marca('solto').t;

  quadro.camera(pega + 0.1, solta - pega, 'destino', { folga: 1.12, ease: 'power2.inOut' });
  som('soltar', solta, 0.6);

  const fimAndou = falar('andou', tAndou);

  quadro.tocar(solta, { de: 'solto', velocidade: 1 });
  quadro.camera(solta + 0.7, 1, 'colunaFim', { folga: 1.06 });

  // 6. Uma célula limpa, com a chamada
  const tFim = batida(Math.max(fimAndou, solta + 1.6) + 0.2);
  const limpa = criar(palco, {
    classe: 'camada',
    zIndex: 6,
    background: `repeating-linear-gradient(0deg, transparent 0 158px, #dfe4ee 158px 160px), repeating-linear-gradient(90deg, transparent 0 358px, #dfe4ee 358px 360px), #fff`,
  });

  tl.fromTo(
    limpa,
    { clipPath: 'inset(0 0 100% 0)' },
    { clipPath: 'inset(0 0 0% 0)', duration: 0.6, ease: 'expo.inOut' },
    tFim - 0.35,
  );

  som('sopro_longo', tFim - 0.35, 0.45);

  const celula = criar(limpa, {
    classe: 'abs',
    left: 60,
    top: 640,
    width: 960,
    height: 480,
    background: '#fff',
    border: '9px solid #2d5bff',
  });

  criar(celula, {
    classe: 'abs',
    right: -22,
    bottom: -22,
    width: 34,
    height: 34,
    background: '#2d5bff',
    border: '5px solid #fff',
  });

  tl.from(celula, { scale: 1.25, autoAlpha: 0, duration: 0.45, ease: 'expo.out' }, tFim);

  const tMande = tFim + 0.15;
  const chamada = frase(celula, 'Mande para|quem cuida|dessa planilha.', {
    left: 50,
    top: 54,
    width: 860,
    fontSize: 116,
  });

  // A última fala já está escrita na célula
  legendarSo(ctx, ['desconto', 'sumiu'], 1400);
  legendarSo(ctx, ['linha', 'andou'], 262);
  legendarSo(ctx, ['ok'], 1185);

  const fimMande = falar('mande', tMande);

  chamada.palavras.forEach((p, i) => {
    tl.set(p, { autoAlpha: 0 }, 0);
    tl.set(p, { autoAlpha: 1 }, tMande + vozes.mande.palavras[i].ini - 0.04);
    som('digitacao', tMande, i ? 0 : 0.25);
  });

  const marca = criar(limpa, {
    classe: 'abs',
    left: 60,
    top: 1230,
    html: pecas.logotipo({ altura: 96 }),
  });

  tl.from(marca, { autoAlpha: 0, y: 30, duration: 0.5, ease: 'power3.out' }, fimMande + 0.1);

  return fimMande + 2;
}

/** Legenda só das falas que ainda não estão escritas na cena. */
function legendarSo({ palco, falas, pecas }, ids, top) {
  const todas = [...falas];

  falas.splice(0, falas.length, ...todas.filter(({ id }) => ids.includes(id)));
  pecas.legenda(palco, { top });
  falas.splice(0, falas.length, ...todas);
}
