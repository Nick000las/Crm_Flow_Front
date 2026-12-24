/**
 * @file Reel "Matiz, com z": as letras do logotipo são as personagens. O r está na palavra errada e
 * vai embora; o mundo azul se recolhe no ponto do i, que depois se abre nas nuances de uma cor.
 */
import { LETRAS } from './letras.js';

export const config = {
  dur: 19,
  trilha: {
    estilo: 'marimba_curiosa',
    bpm: 120,
    semente: 35,
    volume: 0.85,
    secoes: [
      { ate: 2, energia: 0.35 },
      { ate: 4.5, energia: 0.55 },
      { ate: 5, energia: 0, corte: true },
      { ate: 10, energia: 0.75 },
      { ate: 16, energia: 0.6 },
      { ate: 19, energia: 0.9 },
    ],
  },
};

const AZUL = '#2d5bff';
const TINTA = '#0f1b33';
// Unidades do desenho do logotipo: linha de base em 746, topo do x em 275.
const ESCALA = 0.33;
const X0 = 99;
const Y0 = 700;
const VAGA = 322;
const PONTO = { x: 1911, y: 154, r: 73 };

export function montar({ palco, tl, pecas, som }) {
  const { criar, frase, palavra } = pecas;
  const [, , , m, a, , , miolo] = palavra()
    .match(/ d="([^"]+)"/)[1]
    .split('M ')
    .map((d) => `M ${d}`);
  const desenho = { m, a: `${a} ${miolo}`, ...LETRAS };

  /** Um mundo com a palavra inteira; o claro e o azul andam juntos, letra por letra. */
  function mundo(fundo, cor, corDoPonto) {
    const camada = criar(palco, { classe: 'camada', background: fundo, overflow: 'hidden' });
    const chao = criar(camada, { classe: 'camada', transformOrigin: '0 0' });
    const grupos = Object.entries(desenho)
      .map(([nome, d]) => `<g class="${nome}"><path d="${d}" fill="${cor}"/></g>`)
      .join('');

    chao.innerHTML = `<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="overflow:visible;position:absolute" fill-rule="evenodd"><g transform="translate(${X0 - 98 * ESCALA} ${Y0}) scale(${ESCALA})">${grupos}<g class="ponto"><circle cx="${PONTO.x}" cy="${PONTO.y}" r="${PONTO.r}" fill="${corDoPonto}"/></g><g class="s"><text x="0" y="746" font-family="Plus Jakarta Sans" font-weight="800" font-size="905" fill="#8a97ad">s</text></g></g></svg>`;

    return { camada, chao, pega: (nome) => chao.querySelector(`g.${nome}`) };
  }

  const claro = mundo('#f4f6fa', TINTA, AZUL);
  const azul = mundo(AZUL, '#fff', '#fff');
  const nos = (nome) => [claro.pega(nome), azul.pega(nome)];
  const chaos = [claro.chao, azul.chao];
  const tela = (u, v) => ({ x: X0 + (u - 98) * ESCALA, y: Y0 + v * ESCALA });
  /** Câmera: o ponto (u, v) da palavra fica em (px, py) da tela. */
  const olhar = (u, v, zoom, px = 540, py = 900) => {
    const p = tela(u, v);

    return { x: px - p.x * zoom, y: py - p.y * zoom, scale: zoom };
  };
  const pes = { transformOrigin: '50% 100%' };

  tl.set(nos('r'), { x: 1861 - 98, ...pes }, 0);
  tl.set([...nos('i'), ...nos('z'), ...nos('ponto')], { x: VAGA }, 0);
  tl.set([...nos('m'), ...nos('a'), ...nos('t'), ...nos('i'), ...nos('z')], pes, 0);
  tl.set([azul.pega('s'), claro.pega('s'), claro.pega('ponto')], { autoAlpha: 0 }, 0);

  // 1. O r enorme, sem saber que está na palavra errada
  tl.set(chaos, olhar(1987, 510, 5.4, 540, 1010), 0);

  const vizinhas = ['m', 'a', 't', 'i', 'z', 'ponto'].map((nome) => azul.pega(nome));

  tl.set(vizinhas, { opacity: 0.28 }, 0);
  tl.to(vizinhas, { opacity: 1, duration: 0.5 }, 2);

  const abre = frase(palco, 'Esta letra não|trabalha aqui.', {
    left: 80,
    top: 262,
    width: 920,
    fontSize: 118,
    color: '#fff',
    janela: true,
  });

  tl.from(abre.palavras, { yPercent: 115, duration: 0.45, stagger: 0.06, ease: 'expo.out' }, 0);

  [0.5, 1, 1.5].forEach((em, n) => {
    const lado = n % 2 ? -1 : 1;

    tl.to(nos('r'), { rotation: 5 * lado, scaleY: 0.96, duration: 0.14, ease: 'power2.out' }, em);
    tl.to(nos('r'), { rotation: 0, scaleY: 1, duration: 0.3, ease: 'back.out(2)' }, em + 0.14);
    som('impacto_macio', em, 0.35);
  });

  // 2. A palavra errada inteira
  tl.to(abre.palavras, { yPercent: -150, duration: 0.3, stagger: 0.02, ease: 'power3.in' }, 1.95);
  tl.to(chaos, { ...olhar(1435, 510, 1, 540, 960), duration: 0.75, ease: 'expo.inOut' }, 1.95);
  som('sopro_longo', 1.95, 0.5);

  const nao = frase(palco, 'Não é Matriz.', {
    left: 96,
    top: 560,
    width: 900,
    fontSize: 118,
    color: '#fff',
    janela: true,
  });

  tl.from(nao.palavras, { yPercent: 115, duration: 0.5, stagger: 0.07, ease: 'expo.out' }, 2.5);

  // As vizinhas se afastam; o r entende
  const esquerda = [...nos('m'), ...nos('a'), ...nos('t')];
  const direita = [...nos('i'), ...nos('z')];

  tl.to(esquerda, { rotation: -7, duration: 0.25, ease: 'back.out(2.4)' }, 3);
  tl.to(direita, { rotation: 7, duration: 0.25, ease: 'back.out(2.4)' }, 3);
  tl.to(nos('ponto'), { x: VAGA + 70, y: 8, duration: 0.25, ease: 'back.out(2.4)' }, 3);
  som('sopro_curto', 3, 0.35);
  tl.to(nos('r'), { scaleY: 0.62, scaleX: 1.14, duration: 0.4, ease: 'power3.out' }, 3.3);

  // Salta por cima do i, leva o ponto e some pela direita
  tl.to(nos('r'), { scaleY: 1.12, scaleX: 0.94, duration: 0.14, ease: 'power2.in' }, 3.75);
  tl.to(nos('r'), { x: 1861 - 98 + 1500, duration: 0.8, ease: 'none' }, 3.8);
  tl.to(nos('r'), { y: -760, duration: 0.36, ease: 'power2.out' }, 3.8);
  tl.to(nos('r'), { y: 500, duration: 0.44, ease: 'power2.in' }, 4.16);
  tl.to(nos('r'), { rotation: 75, duration: 0.8, ease: 'power1.in' }, 3.8);
  tl.to(nos('ponto'), { x: '+=900', duration: 0.5, ease: 'none' }, 3.98);
  tl.to(nos('ponto'), { y: -1900, duration: 0.5, ease: 'power1.out' }, 3.98);
  som('pop', 3.8, 0.5);
  som('plim', 3.98, 0.35);
  tl.to(esquerda, { rotation: 0, duration: 0.35, ease: 'back.out(3)' }, 4.1);
  tl.to(direita, { rotation: 0, duration: 0.35, ease: 'back.out(3)' }, 4.2);
  tl.to(nao.palavras, { yPercent: -150, duration: 0.28, stagger: 0.03, ease: 'power3.in' }, 4.5);

  // 3. A vaga fecha e o mundo azul vira o ponto do i
  const certo = olhar(1274, 510, 1.13, 540, 960);

  tl.to(direita, { x: 0, duration: 0.3, ease: 'power4.in' }, 4.72);
  tl.to(esquerda, { x: -26, duration: 0.07, yoyo: true, repeat: 1, ease: 'power1.out' }, 5.02);
  som('soltar', 5, 0.6);

  tl.set([...nos('ponto'), ...nos('r')], { autoAlpha: 0, x: 0, y: 0 }, 4.9);
  tl.to(chaos, { ...certo, duration: 0.7, ease: 'expo.inOut' }, 4.95);

  const naTela = (camera) => {
    const p = tela(PONTO.x, PONTO.y);

    return {
      x: p.x * camera.scale + camera.x,
      y: p.y * camera.scale + camera.y,
      r: PONTO.r * ESCALA * camera.scale,
    };
  };
  const circulo = ({ x, y, r }) => `circle(${r}px at ${x}px ${y}px)`;
  const casa = naTela(certo);

  tl.fromTo(
    azul.camada,
    { clipPath: circulo({ ...casa, r: 1900 }) },
    { clipPath: circulo(casa), duration: 0.65, ease: 'expo.inOut', immediateRender: false },
    5,
  );

  tl.set(claro.pega('ponto'), { autoAlpha: 1, x: 0, y: 0, transformOrigin: '50% 50%' }, 5.66);
  tl.set(azul.camada, { autoAlpha: 0 }, 5.67);
  tl.to(claro.pega('ponto'), { scale: 1.35, duration: 0.12, yoyo: true, repeat: 1 }, 5.68);
  som('sopro_longo', 5, 0.6);
  som('plim', 5.62, 0.6);

  const sim = frase(palco, 'É Matiz.', {
    left: 72,
    top: 545,
    width: 900,
    fontSize: 132,
    janela: true,
  });

  palco.insertBefore(sim.el, azul.camada);
  tl.from(sim.palavras, { yPercent: 140, duration: 0.5, stagger: 0.1, ease: 'expo.out' }, 5.55);

  // 4. O s tenta a vaga do z
  const s = claro.pega('s');

  tl.to(sim.palavras, { yPercent: -150, duration: 0.3, stagger: 0.03, ease: 'power3.in' }, 6.95);

  tl.to(
    claro.chao,
    { ...olhar(2230, 510, 3.6, 500, 930), duration: 0.8, ease: 'expo.inOut' },
    6.95,
  );

  som('sopro_curto', 7, 0.45);
  tl.set(s, { autoAlpha: 1, x: 3000, transformOrigin: '50% 100%' }, 7);
  tl.to(s, { x: 2430, duration: 0.42, ease: 'power3.in' }, 7.55);
  som('impacto_macio', 7.97, 0.6);
  tl.to(s, { x: 2190, rotation: -9, duration: 0.5, ease: 'power2.out' }, 7.97);

  tl.to(
    claro.pega('z'),
    { x: -110, scaleX: 0.72, skewX: 8, duration: 0.5, ease: 'power2.out' },
    7.97,
  );

  tl.to(claro.pega('i'), { x: -90, rotation: -6, duration: 0.5, ease: 'power2.out' }, 8);
  tl.to(claro.pega('ponto'), { x: -150, duration: 0.5, ease: 'power2.out' }, 8);
  som('risco', 8, 0.3);

  // O z se estica e devolve
  tl.to(claro.pega('z'), { x: 0, scaleX: 1, skewX: 0, duration: 0.4, ease: 'back.out(3)' }, 8.5);
  tl.to(claro.pega('i'), { x: 0, rotation: 0, duration: 0.4, ease: 'back.out(3)' }, 8.52);
  tl.to(claro.pega('ponto'), { x: 0, duration: 0.45, ease: 'back.out(3)' }, 8.52);
  tl.to(s, { x: 3500, rotation: 130, duration: 0.5, ease: 'power2.out' }, 8.54);
  tl.to(s, { y: -240, duration: 0.5, ease: 'power2.out' }, 8.54);
  tl.set(s, { autoAlpha: 0 }, 9.05);
  som('pop', 8.52, 0.6);

  const comZ = frase(palco, 'Com z.', {
    left: 96,
    top: 1255,
    width: 900,
    fontSize: 200,
    janela: true,
  });

  palco.insertBefore(comZ.el, azul.camada);
  tl.from(comZ.palavras, { yPercent: 115, duration: 0.4, stagger: 0.1, ease: 'expo.out' }, 8.55);

  // 5. O ponto se abre: a origem do nome
  const perto = naTela(olhar(2230, 510, 3.6, 500, 930));
  const cor = criar(palco, { classe: 'camada', background: AZUL });

  tl.set(cor, { autoAlpha: 0 }, 0);
  tl.set(cor, { autoAlpha: 1 }, 9.95);

  tl.fromTo(
    cor,
    { clipPath: circulo(perto) },
    {
      clipPath: circulo({ ...perto, r: 2200 }),
      duration: 0.7,
      ease: 'expo.inOut',
      immediateRender: false,
    },
    9.95,
  );

  som('sopro_longo', 10, 0.55);

  const origem = frase(cor, 'Matiz|é a nuance|de uma cor.', {
    left: 80,
    top: 560,
    width: 940,
    fontSize: 158,
    color: '#fff',
    janela: true,
  });

  tl.from(
    origem.palavras,
    { yPercent: 115, duration: 0.55, stagger: 0.07, ease: 'expo.out' },
    10.25,
  );

  // 6. A cor se divide em nuances, cada uma com o seu negócio
  const nuances = [
    { nome: 'Distribuidora', cor: '#1c3fc4', texto: '#fff' },
    { nome: 'Agência', cor: '#5f82ff', texto: TINTA },
    { nome: 'Assistência técnica', cor: '#a3b8ff', texto: TINTA },
    { nome: 'Software', cor: '#dbe4ff', texto: TINTA },
  ];

  tl.to(
    origem.palavras,
    { yPercent: -150, duration: 0.3, stagger: 0.02, ease: 'power3.in' },
    12.85,
  );

  const faixas = nuances.map((nuance, n) => {
    const altura = n === 3 ? 700 : 215;
    const faixa = criar(cor, {
      classe: 'abs',
      left: 0,
      top: 640 + n * 215,
      width: 1080,
      height: altura + 2,
      background: nuance.cor,
    });
    const nome = frase(faixa, nuance.nome, {
      left: 80,
      top: 66,
      width: 920,
      fontSize: 76,
      color: nuance.texto,
      janela: true,
    });
    const em = 13 + n * 0.125;

    tl.from(faixa, { y: 1300, duration: 0.55, ease: 'expo.out' }, em);
    tl.from(nome.palavras, { yPercent: 115, duration: 0.45, ease: 'expo.out' }, em + 0.2);
    som('pop', em + 0.1, 0.35);

    return faixa;
  });

  const cada = frase(cor, 'Cada negócio|tem a sua.', {
    left: 80,
    top: 290,
    width: 940,
    fontSize: 126,
    color: '#fff',
    janela: true,
  });

  tl.from(cada.palavras, { yPercent: 115, duration: 0.5, stagger: 0.06, ease: 'expo.out' }, 13.15);

  // 7. Tudo volta para o ponto
  tl.set(claro.chao, olhar(1274, 510, 1.13, 540, 900), 11);

  const final = naTela(olhar(1274, 510, 1.13, 540, 900));

  tl.to(
    [...faixas].reverse(),
    { y: 1500, duration: 0.45, stagger: 0.05, ease: 'power3.in' },
    15.75,
  );

  tl.to(cada.palavras, { yPercent: -150, duration: 0.3, stagger: 0.02, ease: 'power3.in' }, 15.9);
  tl.set(comZ.el, { autoAlpha: 0 }, 11);

  tl.fromTo(
    cor,
    { clipPath: circulo({ ...final, r: 1900 }) },
    { clipPath: circulo(final), duration: 0.7, ease: 'expo.inOut', immediateRender: false },
    16.05,
  );

  tl.set(cor, { autoAlpha: 0 }, 16.76);
  tl.to(claro.pega('ponto'), { scale: 1.35, duration: 0.12, yoyo: true, repeat: 1 }, 16.77);
  som('sopro_longo', 16.05, 0.55);
  som('plim', 16.72, 0.6);

  const lema = frase(palco, 'Seu jeito de vender.', {
    left: 94,
    top: 1080,
    width: 940,
    fontSize: 92,
    janela: true,
  });

  tl.from(lema.palavras, { yPercent: 115, duration: 0.55, stagger: 0.07, ease: 'expo.out' }, 16.9);

  return config.dur;
}
