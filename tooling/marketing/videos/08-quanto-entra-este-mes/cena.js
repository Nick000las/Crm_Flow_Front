/**
 * @file Reel "Quanto entra este mês": a tela inteira é tipografia. Os palpites ocupam o quadro todo,
 * até que o número gigante é o da própria previsão e a câmera recua para mostrar de onde ele vem.
 */
const BATIDA = 0.5;
const b = (n) => n * BATIDA;

export const config = {
  dur: b(48),
  tomadas: ['e2-previsao'],
  trilha: {
    estilo: 'house_leve',
    bpm: 120,
    semente: 8,
    volume: 0.85,
    secoes: [
      { ate: b(8), energia: 0.4 },
      { ate: b(15), energia: 0.7 },
      { ate: b(16), energia: 0, corte: true },
      { ate: b(40), energia: 0.95 },
      { ate: b(48), energia: 0.6 },
    ],
  },
};

const AZUL = '#2d5bff';
const TINTA = '#0f1b33';

export function montar({ palco, tl, pecas, som }) {
  const { criar } = pecas;

  palco.style.background = '#fff';

  /**
   * Cartaz de tela cheia: cada linha é esticada até a largura do quadro. Troca em corte seco, com
   * um empurrão curto na direção de `vem`.
   */
  function cartaz({ t, ate, linhas, fundo, cor, topo = 300, vem = 1, teto = 400 }) {
    const folha = criar(palco, {
      classe: 'camada',
      background: fundo,
      overflow: 'hidden',
      zIndex: 4,
    });
    const bloco = criar(folha, { classe: 'abs', left: 60, top: topo, width: 960 });
    const palavras = linhas.map((texto) => {
      const el = criar(bloco, {
        ...{ classe: 'titulo txt', html: texto, display: 'block', width: 'max-content' },
        ...{ fontSize: 200, lineHeight: 1.02, color: cor, letterSpacing: '-0.05em' },
        ...{ whiteSpace: 'nowrap', fontWeight: 700 },
      });

      el.style.fontSize = `${Math.min(teto, (200 * 940) / el.offsetWidth)}px`;

      return el;
    });

    if (t) {
      tl.set(folha, { autoAlpha: 0 }, 0);
      tl.set(folha, { autoAlpha: 1 }, t);
      som('sopro_curto', Math.max(0, t - 0.05), 0.35, vem * 0.4);
    }

    palavras.forEach((el, i) => {
      tl.fromTo(
        el,
        { x: (i % 2 ? -1 : 1) * vem * 170 },
        { x: 0, duration: 0.42, ease: 'expo.out' },
        t + i * 0.03,
      );
    });

    if (ate) {
      tl.set(folha, { autoAlpha: 0 }, ate);
    }

    return { folha, palavras };
  }

  cartaz({
    ...{ t: 0, ate: b(5), linhas: ['Quanto', 'você', 'vende', 'este mês?'], topo: 210 },
    ...{ fundo: '#fff', cor: TINTA },
  });

  cartaz({
    ...{ t: b(5), ate: b(8), linhas: ['Sem', 'abrir a', 'planilha.'], topo: 340 },
    ...{ fundo: AZUL, cor: '#fff', vem: -1 },
  });

  cartaz({
    ...{ t: b(8), ate: b(10), linhas: ['Uns', '80 mil?'], topo: 380 },
    ...{ fundo: '#fff', cor: TINTA },
  });

  cartaz({
    ...{ t: b(10), ate: b(12), linhas: ['Uns', '200?'], topo: 340 },
    ...{ fundo: TINTA, cor: '#fff', vem: -1 },
  });

  cartaz({
    ...{ t: b(12), ate: b(15), linhas: ['Depende', 'do', 'Gustavo.'], topo: 340 },
    ...{ fundo: '#fff', cor: TINTA },
  });

  // O palpite some. O número que enche a tela agora é o do sistema.
  const tela = pecas.tela(palco, 'e2-previsao', {
    ...{ moldura: 'cheia', largura: 1080, altura: 1920, x: 0, y: 0, z: 0, cursor: false },
  });
  const texto = (marca) => ({ ...tela.marca(marca), w: 170 });
  const altoDaFaixa = 800;
  // Com a faixa por cima, o centro que se vê fica mais baixo: a câmera compensa.
  const abaixoDaFaixa = (marca, dy = 0) => {
    const { x, y, h } = tela.marca(marca);

    return { x: x - 6, y: y - 70 + dy, w: 274, h };
  };

  tl.set(tela.el, { autoAlpha: 0 }, 0);
  tl.set(tela.el, { autoAlpha: 1 }, b(16));
  tela.camera(0, 0, { ...texto('realizado'), x: 66, w: 86 }, { folga: 1.1 });
  tela.camera(b(16), b(2.4), texto('realizado'), { folga: 1.16, ease: 'expo.out' });
  som('impacto_macio', b(16), 0.8);

  const faixas = [
    { t: b(18.5), marca: 'realizado', linhas: ['Já', 'entrou.'], fundo: TINTA, cor: '#fff' },
    { t: b(24), marca: 'provavel', linhas: ['Deve', 'entrar.'], fundo: AZUL, cor: '#fff' },
    { t: b(29), marca: 'tudo', linhas: ['Se tudo', 'fechar.'], fundo: TINTA, cor: '#fff' },
    { t: b(34), linhas: ['E o que', 'arrumar.'], fundo: AZUL, cor: '#fff' },
  ];

  faixas.forEach(({ t, marca, linhas, fundo, cor }, i) => {
    const faixa = criar(palco, {
      ...{ classe: 'abs', left: 0, top: 0, width: 1080, height: altoDaFaixa, zIndex: 3 },
      ...{ background: fundo, overflow: 'hidden' },
    });

    if (marca) {
      const aro = tela.contorno(`${marca}-bloco`, { espessura: 2.5, folga: -3, raio: 10 });

      tl.set(aro, { autoAlpha: 0 }, 0);
      tl.fromTo(aro, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2 }, t + b(3));
      tl.set(aro, { autoAlpha: 0 }, faixas[i + 1].t);
    }

    criar(faixa, {
      ...{ classe: 'abs txt', html: 'Dados fictícios', left: 70, top: 208, color: '#ffffffb8' },
      font: "500 34px 'Inter'",
    });

    const bloco = criar(faixa, { classe: 'abs', left: 64, bottom: 56, width: 950 });

    linhas.forEach((linha, j) => {
      const el = criar(bloco, {
        ...{ classe: 'titulo txt', html: linha, color: cor, fontSize: 246, lineHeight: 0.98 },
        ...{ letterSpacing: '-0.05em', fontWeight: 700, whiteSpace: 'nowrap' },
      });

      tl.fromTo(
        el,
        { x: (j % 2 ? -1 : 1) * 260 },
        { x: 0, duration: 0.45, ease: 'expo.out' },
        t + j * 0.04,
      );
    });

    tl.set(faixa, { autoAlpha: 0 }, 0);
    tl.set(faixa, { autoAlpha: 1 }, t);

    if (i) {
      som('impacto_macio', t, 0.45);
    } else {
      tl.from(faixa, { yPercent: -100, duration: 0.4, ease: 'expo.out' }, t);
      som('sopro_curto', t, 0.5);
    }

    if (marca) {
      // Primeiro o número enche a largura; depois a câmera recua e mostra de onde ele sai.
      const { x, y } = tela.marca(`${marca}-bloco`);

      tela.camera(t, 0.5, { x: x + 10, y: y - 10, w: 182, h: 32 }, { folga: 1, ease: 'expo.out' });
      tela.camera(t + b(2.5), 0.45, abaixoDaFaixa(`${marca}-bloco`), { folga: 1.06 });
    }
  });

  const pendencias = tela.marca('Atrasados');

  tela.camera(
    b(34),
    0.9,
    { x: 8, y: pendencias.y - 85, w: 306, h: 200 },
    { folga: 1, ease: 'expo.inOut' },
  );

  cartaz({
    ...{ t: b(39.5), ate: b(44), linhas: ['Salve', 'para a', 'reunião', 'de vendas.'], topo: 215 },
    ...{ fundo: AZUL, cor: '#fff', teto: 370 },
  });

  const { folha } = cartaz({ t: b(44), linhas: [], fundo: '#fff', cor: TINTA });
  const marca = criar(folha, {
    ...{ classe: 'abs', left: 90, top: 690, html: pecas.palavra({ altura: 290, cor: TINTA }) },
  });

  // O ponto do "i" na cor de destaque, como manda o guia.
  marca
    .querySelector('svg')
    .insertAdjacentHTML('beforeend', `<circle cx="1915" cy="150" r="72" fill="${AZUL}"/>`);

  tl.fromTo(marca, { x: 200 }, { x: 0, duration: 0.45, ease: 'expo.out' }, b(44));

  const assina = pecas.frase(folha, 'Seu jeito de vender.', {
    ...{ left: 90, top: 1050, width: 900, fontSize: 92, janela: true },
  });

  tl.from(
    assina.palavras,
    { yPercent: 115, duration: 0.45, stagger: 0.05, ease: 'expo.out' },
    b(44.6),
  );

  return config.dur;
}
