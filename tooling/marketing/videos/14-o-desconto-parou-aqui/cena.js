/**
 * @file Reel "O desconto parou aqui": o número sobe a cada pedido do cliente, passa de uma linha que
 * ninguém explicou e, quando a música some, cai dentro do campo de desconto. A tela dá a resposta.
 */
const B = 0.65; // uma batida a 92 bpm
const CORTE = 8 * B;
const VOLTA = CORTE + 7 * B;
const FIM = VOLTA + 6 * B;

export const config = {
  dur: FIM + 5 * B,
  tomadas: ['e3-desconto'],
  trilha: {
    estilo: 'tensao_leve',
    bpm: 60 / B,
    semente: 14,
    volume: 0.95,
    secoes: [
      { ate: 2 * B, energia: 0.35 },
      { ate: 4 * B, energia: 0.55 },
      { ate: 6 * B, energia: 0.75 },
      { ate: CORTE, energia: 1 },
      { ate: VOLTA, energia: 0, corte: true },
      { ate: FIM + 5 * B, energia: 0.55 },
    ],
  },
};

const TINTA = '#0f1b33';
const CORAL = '#f2665c';
const CHAO = 1560; // onde nasce a coluna
const POR_PONTO = 62; // px por ponto de desconto
const PEDIDOS = [
  { fala: 'Tem desconto?', numero: 5, tamanho: 400 },
  { fala: 'E à vista?', numero: 8, tamanho: 500 },
  { fala: 'E se eu fechar hoje?', numero: 12, tamanho: 620 },
  { fala: 'Fecho com 18.', numero: 18, tamanho: 760 },
];

export function montar({ palco, tl, pecas, som, aoQuadro }) {
  const { criar, frase } = pecas;

  palco.style.background = TINTA;

  // 1. A escalada
  const subida = criar(palco, { classe: 'camada', background: TINTA });
  const coluna = criar(subida, {
    classe: 'abs',
    left: 0,
    top: 0,
    width: 1080,
    height: 1920,
    background: '#22345c',
    transformOrigin: '0 100%',
  });
  const linha = criar(subida, {
    classe: 'abs',
    left: 0,
    top: CHAO - 10 * POR_PONTO,
    width: 1080,
    height: 0,
    borderTop: '6px dashed rgb(255 255 255 / 55%)',
  });
  const nivel = (n) => (1920 - CHAO + n * POR_PONTO) / 1920;

  tl.set(coluna, { scaleY: nivel(0) }, 0);

  const numero = criar(subida, {
    classe: 'abs txt',
    html: '<span class="n">5</span><span style="font-size:.5em;letter-spacing:0">%</span>',
    left: 60,
    top: 520,
    width: 960,
    height: 900,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    font: "800 400px/1 'Plus Jakarta Sans'",
    letterSpacing: '-0.07em',
    color: '#fff',
  });
  const algarismo = numero.firstChild;

  PEDIDOS.forEach(({ fala, numero: n, tamanho }, i) => {
    const t = i * 2 * B;
    const balao = criar(subida, {
      classe: 'abs txt',
      html: fala,
      left: 80,
      top: 270,
      padding: '30px 50px 36px',
      borderRadius: '60px 60px 60px 16px',
      background: '#fff',
      color: TINTA,
      font: "600 84px/1.1 'Plus Jakarta Sans'",
      letterSpacing: '-0.035em',
      whiteSpace: 'nowrap',
      transformOrigin: '0 100%',
    });

    if (i) {
      tl.set(balao, { autoAlpha: 0 }, 0);
      tl.set(balao, { autoAlpha: 1 }, t);
      som('pop', t, 0.5);
    }

    tl.fromTo(
      balao,
      { scale: i ? 0.7 : 0.9 },
      { scale: 1, duration: 0.24, ease: 'back.out(1.7)', immediateRender: i === 0 },
      t,
    );

    if (i < 3) {
      tl.set(balao, { autoAlpha: 0 }, t + 2 * B);
    }

    // A resposta vem uma batida depois do pedido.
    const cede = t + (i ? 0.75 * B : 0.4 * B);

    tl.to(coluna, { scaleY: nivel(n), duration: 0.36, ease: 'back.out(1.6)' }, cede);
    tl.to(numero, { fontSize: tamanho, duration: 0.3, ease: 'back.out(2)' }, cede);
    som('impacto_macio', cede, 0.45 + i * 0.16);

    if (n === 12) {
      tl.set(coluna, { background: CORAL }, cede + 0.08);
      tl.set(linha, { borderTopColor: TINTA }, cede + 0.08);

      tl.fromTo(
        linha,
        { x: -14 },
        { x: 0, duration: 0.3, ease: 'elastic.out(1,0.3)' },
        cede + 0.08,
      );

      som('erro_suave', cede + 0.08, 0.35);
    }
  });

  aoQuadro((t) => {
    const atual = PEDIDOS.findLast((_, i) => t >= i * 2 * B + (i ? 0.75 * B : 0.4 * B));

    algarismo.textContent = atual ? atual.numero : 0;
  });

  // Tremor que cresce até o corte
  tl.to(numero, { x: 7, duration: 0.05, yoyo: true, repeat: 15, ease: 'none' }, CORTE - 0.85);

  // 2. Silêncio: a tela de verdade, sem moldura
  const real = criar(palco, { classe: 'camada', background: '#fff' });

  tl.set(real, { autoAlpha: 0 }, 0);
  tl.set(real, { autoAlpha: 1 }, CORTE);
  tl.set(subida, { autoAlpha: 0 }, CORTE);

  const tela = pecas.tela(real, 'e3-desconto', {
    moldura: 'solta',
    largura: 1080,
    altura: 1920,
    x: 0,
    y: 0,
    foco: 'enquadre_campo',
  });

  tela.el.style.borderRadius = 0;
  tela.visor.style.borderRadius = 0;

  const { tocar, camera, marca } = tela;

  tocar(CORTE, { de: 'digitou', ate: 'avisou', velocidade: 1 });

  // O número cai do ar para dentro do campo.
  const campo = marca('campo');
  const z = tela.estado.zoom;
  const alvo = {
    x: (campo.x + 24 - tela.estado.cx) * z + 540,
    y: (campo.y + campo.h / 2 - tela.estado.cy) * z + 960,
  };
  const caindo = criar(real, {
    classe: 'abs',
    html: '18',
    left: 0,
    top: 0,
    font: "800 760px/1 'Plus Jakarta Sans'",
    letterSpacing: '-0.07em',
    color: CORAL,
    zIndex: 9,
  });

  tl.set(caindo, { xPercent: -50, yPercent: -50, x: 400, y: 970 }, 0);

  tl.to(
    caindo,
    { x: alvo.x, y: alvo.y, scale: 0.055, duration: 0.42, ease: 'power4.in' },
    CORTE + 0.12,
  );

  tl.set(caindo, { autoAlpha: 0 }, CORTE + 0.55);
  som('batida_madeira', CORTE + 0.54, 0.9);

  // O aviso sobe sozinho no silêncio; a câmera vai até ele.
  const avisa = CORTE + 1.5 * B;

  camera(avisa, 0.7, 'enquadre_aviso', { folga: 1.1 });

  const contorno = tela.contorno('aviso', { cor: CORAL, folga: 5, raio: 14, espessura: 2.5 });

  tl.set(contorno, { autoAlpha: 0 }, 0);

  tl.fromTo(
    contorno,
    { autoAlpha: 0, scale: 1.08 },
    { autoAlpha: 1, scale: 1, duration: 0.3, ease: 'power3.out', immediateRender: false },
    avisa + 0.65,
  );

  som('aviso', avisa + 0.65, 0.6);

  // 3. A linha tinha nome
  const faixa = criar(real, {
    classe: 'abs',
    left: 0,
    top: 0,
    width: 1080,
    height: 640,
    background: TINTA,
    zIndex: 4,
  });
  const teto = frase(faixa, 'O teto aqui|é *10%.*', {
    left: 80,
    top: 250,
    width: 900,
    fontSize: 150,
    color: '#fff',
    janela: true,
    '--destaque': CORAL,
  });

  tl.from(faixa, { yPercent: -101, duration: 0.5, ease: 'expo.inOut' }, avisa + 2.4 * B);

  tl.from(
    teto.palavras,
    { yPercent: 115, duration: 0.5, stagger: 0.06, ease: 'expo.out' },
    avisa + 2.4 * B + 0.3,
  );

  som('sopro_curto', avisa + 2.4 * B + 0.05, 0.4);

  // Reduz, o aviso some e o orçamento é criado
  tl.set(contorno, { autoAlpha: 0 }, VOLTA);
  camera(VOLTA - 0.1, 0.6, 'enquadre_final', { folga: 1.05 });
  tocar(VOLTA, { de: 'reduz', ate: 'criou', velocidade: 1.25 });
  tl.to(teto.palavras, { yPercent: -150, duration: 0.3, stagger: 0.03, ease: 'power3.in' }, VOLTA);

  const cabe = frase(faixa, 'Dentro dele,|segue o jogo.', {
    left: 80,
    top: 250,
    width: 920,
    fontSize: 132,
    color: '#fff',
    janela: true,
  });

  tl.from(
    cabe.palavras,
    { yPercent: 115, duration: 0.5, stagger: 0.06, ease: 'expo.out' },
    VOLTA + 0.4,
  );

  // 4. Frase seca
  const fim = criar(palco, { classe: 'camada', background: TINTA, zIndex: 9 });

  tl.fromTo(
    fim,
    { yPercent: 101 },
    { yPercent: 0, duration: 0.45, ease: 'expo.inOut' },
    FIM - 0.25,
  );

  som('sopro_curto', FIM - 0.2, 0.5);

  const seca = frase(fim, 'O limite|é seu.|O sistema|*segura.*', {
    left: 80,
    top: 420,
    width: 920,
    fontSize: 184,
    color: '#fff',
    janela: true,
    lineHeight: 1,
    '--destaque': CORAL,
  });

  tl.from(
    seca.palavras,
    { yPercent: 115, duration: 0.5, stagger: 0.08, ease: 'expo.out' },
    FIM + 0.05,
  );

  som('impacto_macio', FIM + 0.1, 0.6);

  const marcaFinal = criar(fim, {
    classe: 'abs',
    left: 84,
    top: 1290,
    html: pecas.logotipo({ altura: 96, escuro: true, ponto: CORAL }),
  });

  tl.from(marcaFinal, { autoAlpha: 0, y: 24, duration: 0.4, ease: 'power3.out' }, FIM + 1.2 * B);

  return config.dur;
}
