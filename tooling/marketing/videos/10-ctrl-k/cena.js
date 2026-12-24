/**
 * @file Reel "Ctrl+K": a seta do mouse se perde, desiste e cai. Duas teclas gigantes abrem a busca,
 * que leva à previsão e, na segunda volta, acende a luz do vídeo inteiro.
 */
import { tecla } from './teclas.js';

const BATIDA = 0.6;
const b = (n) => n * BATIDA;

export const config = {
  dur: b(21),
  tomadas: ['e2-busca'],
  trilha: {
    estilo: 'synth_noturno',
    bpm: 100,
    semente: 10,
    volume: 0.85,
    secoes: [
      { ate: b(4), energia: 0.35 },
      { ate: b(6), energia: 0, corte: true },
      { ate: b(14), energia: 0.85 },
      { ate: b(21), energia: 1 },
    ],
  },
};

const SETA =
  '<svg width="190" height="216" viewBox="0 0 22 25"><path d="M2 1.5v18.2l4.9-4.3 3 7 3.4-1.5-3-6.8h6.6z" fill="#fff" stroke="#0f1b33" stroke-width="1.2" stroke-linejoin="round"/></svg>';

export function montar({ palco, tl, pecas, som, aoQuadro }) {
  const { criar, frase } = pecas;

  palco.style.background = '#0b1428';

  // 1. A seta procura
  const perdida = frase(palco, 'Não sei onde|fica essa tela.', {
    ...{ left: 80, top: 520, width: 940, fontSize: 146, color: '#fff', janela: true },
  });
  const seta = criar(palco, { classe: 'abs', html: SETA, left: 0, top: 0, zIndex: 9 });

  tl.from(
    perdida.el,
    { scale: 1.08, transformOrigin: '0 50%', duration: 0.7, ease: 'expo.out' },
    0,
  );

  // Um menu sem fim, que acende por onde a seta passa.
  const menus = [0.62, 0.4, 0.78, 0.5, 0.7, 0.36].map((parte, i) =>
    criar(palco, {
      ...{ classe: 'abs', left: 80 + (i % 2) * 480, top: 980 + Math.floor(i / 2) * 170 },
      ...{ width: 440, height: 130, borderRadius: 26, background: '#15213b' },
      html: `<i style="position:absolute;left:34px;top:52px;width:${parte * 370}px;height:26px;border-radius:13px;background:#31456f"></i>`,
    }),
  );

  aoQuadro(() => {
    const ponta = seta.getBoundingClientRect();

    menus.forEach((menu) => {
      const r = menu.getBoundingClientRect();
      const dentro =
        ponta.left > r.left && ponta.left < r.right && ponta.top > r.top && ponta.top < r.bottom;

      menu.style.background = dentro ? '#2b407066' : '#15213b';
      menu.style.boxShadow = dentro ? 'inset 0 0 0 4px #5b80ff' : '';
    });
  });

  tl.to(menus, { y: 1100, duration: 0.45, stagger: 0.03, ease: 'power3.in' }, b(4.7));

  tl.set(seta, { x: 700, y: 1500 }, 0);

  [
    [250, 1060, 0.05],
    [790, 1220, 0.6],
    [330, 1400, 1.15],
    [770, 1050, 1.65],
  ].forEach(([x, y, t]) => {
    tl.to(seta, { x, y, duration: 0.45, ease: 'power3.inOut' }, t);
    som('sopro_curto', t + 0.1, 0.18);
  });

  // 2. E desiste
  tl.to(
    perdida.palavras,
    { yPercent: -150, duration: 0.25, stagger: 0.02, ease: 'power3.in' },
    b(3.6),
  );

  const basta = frase(palco, 'E não vou|procurar.', {
    ...{ left: 80, top: 480, width: 960, fontSize: 208, color: '#fff', janela: true },
  });

  tl.from(basta.palavras, { yPercent: 115, duration: 0.4, stagger: 0.05, ease: 'expo.out' }, b(4));
  tl.to(seta, { rotation: 96, duration: 0.35, ease: 'power2.in' }, b(4.4));
  tl.to(seta, { y: 2100, duration: 0.55, ease: 'power3.in' }, b(4.5));
  som('sopro_longo', b(4.5), 0.5);

  // 3. Duas teclas
  tl.to(
    basta.palavras,
    { yPercent: -150, duration: 0.2, stagger: 0.02, ease: 'power3.in' },
    b(5.6),
  );

  const teclado = criar(palco, { classe: 'camada', zIndex: 5 });
  const ctrl = tecla(pecas, teclado, { texto: 'Ctrl', x: 90, y: 430, w: 900, h: 440, letra: 260 });
  const k = tecla(pecas, teclado, { texto: 'K', x: 90, y: 940, w: 900, h: 560, letra: 420 });

  tl.from(ctrl.base, { x: -1200, duration: 0.4, ease: 'expo.out' }, b(6) - 0.12);
  tl.from(k.base, { x: 1200, duration: 0.4, ease: 'expo.out' }, b(6) - 0.04);
  ctrl.apertar(tl, b(7), { solta: 0 });
  k.apertar(tl, b(7.5), { solta: 0 });
  som('impacto_macio', b(6), 0.6);
  som('batida_madeira', b(7), 0.8);
  som('batida_madeira', b(7.5), 0.9);

  // 4. A tecla K vira a tela
  const tela = pecas.tela(palco, 'e2-busca', {
    ...{ moldura: 'cheia', largura: 1080, altura: 1920, x: 0, y: 0, z: 1, cursor: false },
  });
  const DESCE = 330;
  const abre = b(8);
  const ENTER = [b(11), b(16)];
  const em = (marca) => tela.marca(marca).t;
  // A marca aponta para o quadro seguinte, já com a tecla apertada.
  const antes = (marca) => em(marca) - 2 / 30;

  tl.set(tela.el, { autoAlpha: 0, y: DESCE }, 0);
  tl.set(tela.el, { autoAlpha: 1 }, abre - 0.12);
  tl.to(ctrl.base, { y: -1300, duration: 0.3, ease: 'power3.in' }, abre - 0.28);
  tl.to(k.face, { autoAlpha: 0, duration: 0.1 }, abre - 0.28);

  tl.to(k.base, { scale: 3.4, autoAlpha: 0, duration: 0.42, ease: 'power3.in' }, abre - 0.24);

  som('sopro_longo', abre - 0.25, 0.5);

  // Acima da tela, a palavra digitada em tamanho de cartaz.
  const teto = criar(palco, {
    ...{ classe: 'abs', left: 0, top: 0, width: 1080, height: 780, zIndex: 2 },
    background: 'linear-gradient(#0b1428 0 62%, #0b142800)',
  });
  const digitado = criar(palco, {
    ...{ classe: 'abs titulo txt', left: 80, top: 236, color: '#fff', zIndex: 3 },
    ...{ fontSize: 188, letterSpacing: '-0.05em', whiteSpace: 'nowrap' },
  });

  tl.set(teto, { autoAlpha: 0 }, 0);
  tl.set(teto, { autoAlpha: 1 }, abre - 0.12);

  const sequencias = [
    {
      palavra: 'previsão',
      de: 'inicio',
      ate: 'enter',
      volta: 'previsao',
      t: abre,
      enter: ENTER[0],
    },
    {
      palavra: 'tema claro',
      de: 'previsao',
      ate: 'claro',
      volta: 'fim',
      t: b(13),
      enter: ENTER[1],
    },
  ];

  aoQuadro((t) => {
    const atual = sequencias.findLast((s) => t >= s.t) ?? sequencias[0];
    const quadro = tela.estado.t;
    const letras = tela.dados.teclas.filter(
      (instante) => instante > em(atual.de) + 0.2 && instante < em(atual.ate) && instante <= quadro,
    ).length;
    const piscando = t % 0.6 < 0.4 ? 1 : 0;

    digitado.innerHTML = `${atual.palavra.slice(0, letras)}<i style="display:inline-block;width:12px;height:150px;margin-left:10px;vertical-align:-20px;background:#5b80ff;opacity:${piscando}"></i>`;
    digitado.style.visibility = t >= atual.t + 0.2 && t < atual.enter + 0.05 ? 'visible' : 'hidden';
  });

  const enter = tecla(pecas, palco, {
    ...{ texto: 'Enter', x: 170, y: 1262, w: 740, h: 240, letra: 150, canto: 70 },
  });

  enter.base.style.zIndex = 6;
  tl.set(enter.base, { autoAlpha: 0 }, 0);

  sequencias.forEach(({ de, ate, volta, t, enter: aperta }) => {
    tela.tocar(t, { de, ate: antes(ate) });
    tl.set(tela.el, { y: DESCE }, t);
    tl.set(teto, { autoAlpha: 1 }, t);

    tl.set(enter.base, { autoAlpha: 1 }, aperta - 0.42);

    tl.fromTo(
      enter.base,
      { y: 800 },
      { y: 0, duration: 0.3, ease: 'expo.out', immediateRender: false },
      aperta - 0.42,
    );

    enter.apertar(tl, aperta, { solta: 0 });
    som('batida_madeira', aperta, 0.9);
    tl.to(enter.base, { y: 900, duration: 0.3, ease: 'power3.in' }, aperta + 0.16);

    tl.set(
      enter.tampa,
      {
        y: 0,
        boxShadow: 'inset 0 4px 0 #4a6296, inset 0 -10px 0 #121d36, 0 34px 0 -2px #0b1428',
        backgroundImage: 'linear-gradient(#2a3d66, #1b2a4a 70%)',
      },
      aperta + 0.5,
    );

    tela.tocar(aperta, { de: ate, ate: volta, sons: false });
    tl.to(tela.el, { y: 0, duration: 0.5, ease: 'expo.inOut' }, aperta + 0.1);
    tl.to(teto, { autoAlpha: 0, duration: volta === 'fim' ? 0.02 : 0.25 }, aperta + 0.05);
  });

  som('sopro_curto', ENTER[0] + 0.15, 0.4);
  tl.set(palco, { background: '#ffffff' }, ENTER[1] + 0.07);
  som('interruptor', ENTER[1] + 0.1, 0.9);

  // 5. A luz acendeu
  const claro = criar(palco, { classe: 'camada', background: '#f4f6fa', zIndex: 8 });

  tl.set(claro, { clipPath: 'circle(0% at 50% 36%)' }, 0);

  tl.to(
    claro,
    { clipPath: 'circle(130% at 50% 36%)', duration: 0.6, ease: 'expo.inOut' },
    b(18) - 0.3,
  );

  const fim = frase(claro, 'Ctrl + K.|Digite.|*Chegou.*', {
    ...{ left: 80, top: 470, width: 960, fontSize: 216, janela: true, letterSpacing: '-0.045em' },
  });

  [0, 3, 4].forEach((inicio, i) => {
    const fatia = fim.palavras.slice(inicio, [3, 4, 5][i]);

    tl.from(fatia, { yPercent: 115, duration: 0.4, ease: 'expo.out' }, b(18 + i * 0.5));
    som('tecla', b(18 + i * 0.5), 0.6);
  });

  return config.dur;
}
