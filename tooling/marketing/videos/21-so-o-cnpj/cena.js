/**
 * @file Reel "Só o CNPJ": quatorze dígitos enchem a tela, um por tecla. A câmera recua, eles viram o
 * campo da ficha de verdade e a consulta preenche o resto.
 */
export const config = {
  dur: 15,
  tomadas: ['e4-cnpj'],
  trilha: {
    estilo: 'funk_minimal',
    bpm: 100,
    semente: 21,
    volume: 0.85,
    secoes: [
      { ate: 2.4, energia: 0.15 },
      { ate: 4.2, energia: 0, corte: true },
      { ate: 12, energia: 0.8 },
      { ate: 15, energia: 0.55 },
    ],
  },
};

const LINHAS = ['99.', '345.', '678/', '0001–', '73'];
const TINTA = '#0f1b33';
const AZUL = '#2d5bff';

export function montar({ palco, tl, pecas, som }) {
  const { criar, frase, letras } = pecas;

  palco.style.background = '#fff';

  // 1. Um dígito por tecla
  const muro = criar(palco, { classe: 'camada', background: AZUL, zIndex: 5 });
  const bloco = criar(muro, {
    classe: 'abs',
    left: 62,
    top: 412,
    transformOrigin: '0 0',
    font: "700 292px/0.79 'Plus Jakarta Sans'",
    letterSpacing: '-0.055em',
    color: '#fff',
  });
  const todas = LINHAS.flatMap((linha) => letras(criar(bloco, { html: linha })));
  let conta = 0;

  const cursor = criar(muro, {
    classe: 'abs',
    left: 0,
    top: 0,
    width: 14,
    height: 208,
    background: '#fff',
  });

  tl.set(todas.slice(1), { autoAlpha: 0 }, 0);

  for (const letra of todas) {
    const digito = /\d/.test(letra.textContent);
    const t = digito ? 0.05 + conta * 0.15 : 0.05 + (conta - 1) * 0.15 + 0.06;
    const caixa = letra.getBoundingClientRect();

    if (digito) {
      conta += 1;
      som('tecla', t, 0.5, (conta % 5) * 0.16 - 0.32);
    }

    tl.set(letra, { autoAlpha: 1 }, t);

    tl.set(cursor, { x: caixa.right + 16, y: caixa.top + 12 }, t);

    if (digito) {
      tl.fromTo(
        letra,
        { scale: 1.14 },
        { scale: 1, duration: 0.16, ease: 'power3.out', immediateRender: false },
        t,
      );
    }
  }

  [2.4, 3, 3.6].forEach((t) => {
    tl.set(cursor, { autoAlpha: 0 }, t);
    tl.set(cursor, { autoAlpha: 1 }, t + 0.3);
  });

  const abre = frase(muro, 'Da empresa nova,|você só tem isto.', {
    left: 74,
    top: 226,
    width: 940,
    fontSize: 78,
    color: '#fff',
  });

  tl.from(
    abre.palavras,
    { autoAlpha: 0, y: 20, duration: 0.3, stagger: 0.07, ease: 'power3.out' },
    0.1,
  );

  // 2. Já basta
  const basta = criar(palco, { classe: 'camada', background: TINTA, zIndex: 6 });
  const dito = frase(basta, 'Já|basta.', {
    left: 62,
    top: 620,
    width: 1000,
    fontSize: 330,
    lineHeight: 0.92,
    color: '#fff',
  });

  tl.set(basta, { autoAlpha: 0 }, 0);
  tl.set(basta, { autoAlpha: 1 }, 3);
  tl.set(dito.palavras[1], { autoAlpha: 0 }, 0);
  tl.set(dito.palavras[1], { autoAlpha: 1 }, 3.3);
  som('batida_madeira', 3, 0.7);
  som('impacto_macio', 3.3, 0.75);

  // 3. A ficha de verdade
  tl.to(basta, { yPercent: -100, duration: 0.45, ease: 'expo.inOut' }, 4.05);
  tl.set(muro, { autoAlpha: 0 }, 3.5);
  som('sopro_curto', 4.1, 0.5);

  const ficha = pecas.tela(palco, 'e4-cnpj', {
    moldura: 'solta',
    largura: 1080,
    altura: 1500,
    x: 0,
    y: 420,
    foco: 'campo',
  });

  const VELOCIDADE = 0.78;
  const noFilme = (marca) => 4.5 + (ficha.marca(marca).t - ficha.marca('inicio').t) / VELOCIDADE;

  ficha.tocar(4.5, { de: 'inicio', ate: 'fim', velocidade: VELOCIDADE });

  // Um rótulo por etapa, na faixa de cima
  palco.style.background = AZUL;

  const rotulo = (conteudo, entra, sai) => {
    const { palavras } = frase(palco, conteudo, {
      left: 74,
      top: 236,
      width: 940,
      fontSize: 104,
      color: '#fff',
      janela: true,
      zIndex: 3,
    });

    tl.from(palavras, { yPercent: 115, duration: 0.45, stagger: 0.05, ease: 'expo.out' }, entra);

    if (sai) {
      tl.to(palavras, { yPercent: -150, duration: 0.25, stagger: 0.02, ease: 'power3.in' }, sai);
    }
  };
  const achou = noFilme('sugestoes');
  const aplicou = noFilme('aplicado') - 0.3;

  rotulo('Um clique.', 4.35, achou + 0.15);
  rotulo('Você confere.', achou + 0.5, aplicou - 0.35);
  rotulo('O resto já veio.', aplicou);
  som('pop', achou, 0.5);
  som('sucesso', aplicou, 0.5);

  // Os campos preenchidos acendem um a um
  ['empresa', 'cidade', 'uf'].forEach((nome, i) => {
    const luz = ficha.contorno(nome, { cor: AZUL, folga: 4, raio: 12, espessura: 3 });
    const t = noFilme('fim') - 1.6 / VELOCIDADE + 0.25 + i * 0.3;

    tl.fromTo(luz, { autoAlpha: 0, scale: 1.05 }, { autoAlpha: 1, scale: 1, duration: 0.25 }, t);
    som('plim', t, 0.35, i * 0.2 - 0.2);
  });

  return config.dur;
}
