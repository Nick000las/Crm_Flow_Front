/**
 * @file Reel "Barra": quatro teclas e a resposta está escrita. Sem música: só o teclado. A barra é o
 * personagem; cai no começo, varre a tela como uma lâmina e volta ao lugar para o vídeo recomeçar.
 */
export const config = {
  dur: 12.6,
  tomadas: ['e6-33-barra'],
};

const TINTA = '#0f1b33';
const AZUL = '#2d5bff';
const FUNDO = '#eef2f9';
const GIRO = 18;
const INCLINA = Math.tan((GIRO * Math.PI) / 180);
const FORA = 1750;
const caixa = (x, y, w, h) => ({ x, y, w, h });
const ENTER =
  '<svg width="243" height="270" viewBox="0 0 270 300" fill="none" stroke="#0f1b33" stroke-width="46" stroke-linecap="round" stroke-linejoin="round"><path d="M236 40 V130 Q236 176 190 176 H48"/><path d="M112 106 L42 176 L112 246"/></svg>';
/** Cada tecla: o que aparece, onde e quando. */
const TECLAS = [
  { letra: '/', x: 90, t: 1.95 },
  { letra: 'p', x: 300, t: 3.05 },
  { letra: 'r', x: 556, t: 3.85 },
  { letra: ENTER, x: 765, t: 5.15 },
];

export function montar({ palco, tl, pecas, som, aoQuadro }) {
  const { criar, frase } = pecas;

  palco.style.background = FUNDO;

  const cena = criar(palco, { classe: 'camada', background: '#dfe6f3', zIndex: 2 });
  const barra = criar(palco, {
    ...{
      classe: 'abs',
      left: 0,
      top: 0,
      width: 190,
      background: AZUL,
      borderRadius: 95,
      zIndex: 5,
    },
  });
  /** `x`: onde a barra cruza o meio da tela; `corte`: até onde a cena aparece, à esquerda dela. */
  const lamina = { x: 540, y: 860, altura: 1180, escala: 1, corte: -FORA };

  aoQuadro(() => {
    const topo = lamina.corte + 960 * INCLINA;
    const pe = lamina.corte - 960 * INCLINA;

    barra.style.height = `${lamina.altura}px`;
    barra.style.transform = `translate(${lamina.x - 95}px, ${lamina.y - lamina.altura / 2}px) rotate(${GIRO}deg) scale(${lamina.escala})`;
    cena.style.clipPath = `polygon(-3000px 0, ${topo}px 0, ${pe}px 1920px, -3000px 1920px)`;
  });

  // 1. A barra cai
  tl.fromTo(lamina, { escala: 1.14 }, { escala: 1, duration: 0.22, ease: 'back.out(3)' }, 0);
  som('tecla', 0, 1);
  som('impacto_macio', 0, 0.6);

  // 2. Recua e varre: por onde passa, aparece a conversa
  tl.to(lamina, { x: -560, altura: 3000, y: 960, duration: 0.34, ease: 'power3.in' }, 0.72);
  tl.to(lamina, { x: FORA, duration: 0.55, ease: 'power2.inOut' }, 1.06);

  tl.fromTo(
    lamina,
    { corte: -560 },
    { corte: FORA, duration: 0.55, ease: 'power2.inOut', immediateRender: false },
    1.06,
  );

  som('sopro_curto', 1.1, 0.5);

  const tela = pecas.tela(cena, 'e6-33-barra', {
    ...{ moldura: 'solta', largura: 980, altura: 800, x: 50, y: 632 },
  });
  const LISTA = caixa(14, 494, 424, 346);

  tela.camera(0, 0, caixa(14, 640, 330, 200), { folga: 1 });
  tl.set(tela.estado, { t: 0.3, vivo: 0 }, 0);

  criar(cena, {
    ...{ classe: 'abs txt', html: 'Demonstração em ambiente de teste' },
    ...{ left: 90, top: 1450, width: 900, textAlign: 'center', color: '#46536e' },
    font: "500 34px 'Inter'",
  });

  // 3. Quatro teclas, uma de cada vez
  const letras = TECLAS.map(({ letra, x, t }, i) => {
    const el = criar(cena, {
      ...{ classe: 'abs titulo', html: letra, left: x, top: i === 3 ? 262 : 150 },
      ...{ fontSize: 400, lineHeight: 1, color: i ? TINTA : AZUL },
    });
    const marca = tela.marca(`tecla-${i}`).t;

    tl.set(el, { autoAlpha: 0 }, 0);
    tl.set(el, { autoAlpha: 1 }, t);
    tl.fromTo(el, { scale: 1.3 }, { scale: 1, duration: 0.2, ease: 'back.out(2.6)' }, t);

    tl.fromTo(
      tela.el,
      { y: 0 },
      { y: 9, duration: 0.05, yoyo: true, repeat: 1, immediateRender: false },
      t,
    );

    tela.tocar(t - 0.03, { de: marca - 0.03, ate: marca + 0.75, sons: false });
    som('tecla', t, 1);
    som('batida_madeira', t, i === 3 ? 0.5 : 0.22);

    return el;
  });

  tela.camera(TECLAS[0].t + 0.05, 0.6, LISTA, { folga: 1, ease: 'expo.out' });
  tela.camera(TECLAS[2].t + 0.35, 0.7, caixa(14, 640, 372, 200), { folga: 1 });
  tela.camera(TECLAS[3].t + 0.05, 0.6, LISTA, { folga: 1, ease: 'expo.out' });

  // 4. A conta
  const conta = TECLAS[3].t + 0.75;
  const texto = frase(cena, 'Quatro teclas.|*23 palavras.*', {
    ...{ left: 70, top: 272, width: 960, fontSize: 132, lineHeight: 1.02, janela: true },
    '--destaque': AZUL,
  });

  tl.to(letras, { y: -520, duration: 0.35, stagger: 0.04, ease: 'power3.in' }, conta - 0.2);
  tl.set(letras, { autoAlpha: 0 }, conta + 0.4);
  tl.set(texto.el, { autoAlpha: 0 }, 0);
  tl.set(texto.el, { autoAlpha: 1 }, conta + 0.15);

  tl.from(
    texto.palavras,
    { yPercent: 125, duration: 0.45, stagger: 0.12, ease: 'expo.out' },
    conta + 0.15,
  );

  const aro = tela.contorno('cheio', { cor: AZUL, espessura: 3, folga: 5, raio: 14 });

  tl.set(aro, { autoAlpha: 0 }, 0);
  tl.fromTo(aro, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2 }, conta + 0.5);
  tl.to(aro, { autoAlpha: 0, duration: 0.15 }, conta + 1.75);

  // 5. Enviar, e a barra varre de volta
  const clique = tela.marca('clicou').t;
  const enviar = conta + 2.5;

  tl.to(tela.estado, { vivo: 1, duration: 0.15 }, enviar - 0.6);
  tela.tocar(enviar - 0.62, { de: clique - 0.7, ate: clique - 0.17, sons: false });
  som('clique', enviar - 0.05, 0.9);

  const volta = enviar + 0.08;

  tl.to(lamina, { x: -FORA, corte: -FORA, duration: 0.6, ease: 'power2.inOut' }, volta);
  som('mensagem_enviada', volta + 0.05, 0.55);

  const fim = frase(palco, 'A resposta|já estava|*pronta.*', {
    ...{ left: 90, top: 520, width: 900, fontSize: 176, lineHeight: 1, janela: true, zIndex: 1 },
    '--destaque': AZUL,
  });

  tl.set(fim.el, { autoAlpha: 0 }, 0);
  tl.set(fim.el, { autoAlpha: 1 }, volta + 0.3);

  tl.from(
    fim.palavras,
    { yPercent: 125, duration: 0.45, stagger: 0.07, ease: 'expo.out' },
    volta + 0.3,
  );

  const marca = criar(palco, {
    ...{ classe: 'abs', left: 90, top: 1130, zIndex: 1, html: pecas.palavra({ altura: 104 }) },
  });

  tl.set(marca, { autoAlpha: 0 }, 0);
  tl.fromTo(marca, { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.4 }, volta + 0.95);

  // 6. Tudo sai e a barra desce até onde começou
  const recomeca = volta + 2.95;

  tl.to([fim.el, marca], { x: -1100, duration: 0.35, ease: 'power3.in' }, recomeca - 0.35);
  tl.set(lamina, { x: 1150, y: -1000, altura: 1180, escala: 1.14 }, recomeca - 0.3);
  tl.to(lamina, { x: 540, y: 860, duration: 0.3, ease: 'power3.in' }, recomeca - 0.05);

  return recomeca + 0.27;
}
