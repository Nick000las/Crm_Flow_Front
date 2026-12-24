/**
 * @file Reel "A volta completa": seis telas do sistema dispostas em um círculo. A câmera acompanha a
 * mesma cliente ao longo da volta, sem corte, e no fim recua para mostrar o desenho inteiro.
 */
import { PARADAS } from './paradas.js';

const VOZ = { voz: 'pm_alex', velocidade: 1 };
const falada = (id, texto) => ({ id, texto, ...VOZ });

export const config = {
  dur: 48,
  tomadas: PARADAS.map(({ tomada }) => tomada),
  trilha: {
    estilo: 'house_leve',
    bpm: 120,
    semente: 36,
    volume: 0.7,
    secoes: [
      { ate: 4, energia: 0.35 },
      { ate: 26, energia: 0.6 },
      { ate: 40, energia: 0.8 },
      { ate: 48, energia: 0.95 },
    ],
  },
  narracao: [
    falada('abre', 'Uma venda, do primeiro contato ao pós-venda. Em uma volta só.'),
    ...PARADAS.map(({ id, fala }) => falada(id, fala)),
    falada('fim', 'As etapas são as suas.'),
    falada('cta', 'Me conte como você vende.'),
  ],
};

const GRAU = Math.PI / 180;
const RAIO = 1560;
const LONGE = 0.27;
const AZUL = '#2d5bff';
const FUNDO = '#e9edf5';
const TINTA = '#0f1b33';
const MEIO = 880;
const anguloDa = (i) => -90 + i * 60;
const naVolta = (graus, raio = RAIO) => ({
  x: Math.cos(graus * GRAU) * raio,
  y: Math.sin(graus * GRAU) * raio,
});

function desenharTrilho(criar, mundo) {
  const trilho = criar(mundo, { classe: 'abs', left: 0, top: 0 });

  trilho.innerHTML = `<svg width="10" height="10" style="overflow:visible;position:absolute" fill="none" stroke-width="30">
    <circle r="${RAIO}" stroke="#cdd6e6"/>
    <circle class="feito" r="${RAIO}" stroke="${AZUL}" pathLength="360" stroke-dasharray="0 720" transform="rotate(-90)"/>
  </svg>`;

  return trilho.querySelector('.feito');
}

function desenharFicha(criar, mundo) {
  const ficha = criar(mundo, {
    ...{ classe: 'abs', html: '<i></i>Lívia Prado', left: -290, top: -80, width: 580, height: 160 },
    ...{ borderRadius: 80, background: TINTA, color: '#fff', zIndex: 1 },
    ...{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '26px' },
    ...{ font: "600 72px 'Plus Jakarta Sans'", letterSpacing: '-0.02em' },
  });

  Object.assign(ficha.firstChild.style, {
    ...{ width: '44px', height: '44px', borderRadius: '50%', background: AZUL },
  });

  return ficha;
}

export function montar({ palco, tl, pecas, som, falar, falas, aoQuadro }) {
  const { criar, frase } = pecas;

  palco.style.background = FUNDO;

  const mundo = criar(palco, {
    ...{ classe: 'abs', left: 0, top: 0, width: 0, height: 0, transformOrigin: '0 0' },
  });
  const feito = desenharTrilho(criar, mundo);
  const ficha = desenharFicha(criar, mundo);
  const nomes = [];
  const telas = PARADAS.map(({ tomada, nome, moldura, largura, altura }, i) => {
    const { x, y } = naVolta(anguloDa(i));

    nomes.push(
      criar(mundo, {
        ...{
          classe: 'abs titulo',
          html: nome,
          left: x - largura / 2 + 6,
          top: y - altura / 2 - 142,
        },
        ...{ fontSize: 104, color: TINTA, whiteSpace: 'nowrap', opacity: 0 },
        ...{ background: FUNDO, padding: '0 24px', marginLeft: -24, borderRadius: 30 },
      }),
    );

    return pecas.tela(mundo, tomada, {
      ...{ moldura, largura, altura, x: x - largura / 2, y: y - altura / 2, z: 2 },
    });
  });

  /** `giro`: onde a câmera está; `passo`: onde a cliente está; `arco`: quanto da volta já foi. */
  const cam = { giro: -90, passo: -90, arco: 0, zoom: LONGE, raio: 0, dy: -125 };

  aoQuadro(() => {
    const p = naVolta(cam.giro, cam.raio);
    const c = naVolta(cam.passo);

    mundo.style.transform = `translate(${540 - p.x * cam.zoom}px, ${MEIO + cam.dy - p.y * cam.zoom}px) scale(${cam.zoom})`;
    ficha.style.transform = `translate(${c.x}px, ${c.y}px)`;
    feito.setAttribute('stroke-dasharray', `${cam.arco} 720`);

    // Só a parada em cena mostra o nome.
    nomes.forEach((nome, i) => {
      const longe = Math.abs(cam.giro - anguloDa(i)) / 26;

      nome.style.opacity =
        Math.min(1, Math.max(0, (cam.zoom - 0.6) / 0.2)) * Math.max(0, 1 - longe);
    });
  });

  const centro = (texto, extra = {}) =>
    frase(palco, texto, {
      ...{ left: 140, top: 667, width: 800, fontSize: 88, lineHeight: 0.98 },
      ...{ textAlign: 'center', janela: true, '--destaque': AZUL, ...extra },
    });
  const entrar = ({ el, palavras }, t) => {
    tl.set(el, { autoAlpha: 0 }, 0);
    tl.set(el, { autoAlpha: 1 }, t);
    tl.from(palavras, { yPercent: 125, duration: 0.5, stagger: 0.06, ease: 'expo.out' }, t);
  };
  const sair = ({ palavras }, t) =>
    tl.to(palavras, { yPercent: -150, duration: 0.25, stagger: 0.02, ease: 'power3.in' }, t);

  // 1. A volta inteira, percorrida uma vez, e o mergulho na primeira parada
  const abertura = centro('Uma venda.|Uma *volta.*');

  tl.from(
    abertura.palavras.slice(2),
    { yPercent: 125, duration: 0.45, stagger: 0.12, ease: 'expo.out' },
    0.25,
  );

  const fimAbre = falar('abre', 0.15);
  const mergulho = fimAbre - 0.55;

  tl.to(cam, { passo: 270, arco: 360, duration: mergulho - 0.5, ease: 'sine.inOut' }, 0.1);
  tl.set(cam, { passo: -90 }, mergulho - 0.3);
  tl.to(cam, { arco: 0, duration: 0.6, ease: 'power2.in' }, mergulho - 0.2);
  sair(abertura, mergulho - 0.1);
  tl.to(cam, { zoom: 1, raio: RAIO, dy: 0, duration: 1.2, ease: 'expo.inOut' }, mergulho);
  som('sopro_longo', mergulho + 0.2, 0.5);

  // 2. Seis paradas
  let em = mergulho + 1.05;

  PARADAS.forEach(({ id, velocidade = 1, ate, camera, tarde = 0 }, i) => {
    const tela = telas[i];
    const ini = em - 0.15 + tarde;
    const quando = (x) => ini + (typeof x === 'string' ? tela.marca(x).t : x) / velocidade;
    const fim = Math.max(falar(id, em + 0.05) + 0.35, tela.tocar(ini, { ate, velocidade }) + 0.1);
    const sai = Math.ceil(fim * 4) / 4;

    for (const [t, dur, foco] of camera) {
      tela.camera(quando(t), dur, foco, { folga: 1 });
    }

    tl.to(tela.estado, { vivo: 0, duration: 0.2 }, sai - 0.2);

    if (i === PARADAS.length - 1) {
      em = sai;

      return;
    }

    const alvo = anguloDa(i + 1);

    tela.camera(sai + 0.1, 0.9, 'tudo');
    tl.to(cam, { passo: alvo, arco: alvo + 90, duration: 1, ease: 'power3.inOut' }, sai - 0.15);
    tl.to(cam, { giro: alvo, duration: 1.1, ease: 'power3.inOut' }, sai - 0.05);
    tl.to(cam, { zoom: 0.8, duration: 0.55, ease: 'sine.in' }, sai - 0.05);
    tl.to(cam, { zoom: 1, duration: 0.55, ease: 'sine.out' }, sai + 0.5);
    som('sopro_curto', sai + 0.1, 0.4);
    em = sai + 0.95;
  });

  // 3. A volta se fecha e o desenho aparece
  telas.at(-1).camera(em, 1, 'tudo');
  tl.to(cam, { passo: 270, arco: 360, duration: 1.4, ease: 'power2.inOut' }, em + 0.1);
  tl.to(cam, { zoom: LONGE, raio: 0, dy: -125, duration: 1.3, ease: 'expo.inOut' }, em - 0.1);
  som('sopro_longo', em, 0.5);
  som('plim', em + 1.4, 0.5);

  const fimSuas = falar('fim', em + 0.75);
  const jeito = centro('Do jeito que|*você* vende.');
  const troca = Math.max(fimSuas + 0.35, em + 2.6);

  entrar(jeito, em + 0.8);
  sair(jeito, troca - 0.25);

  const convite = centro('Me conte|como você *vende.*');

  entrar(convite, troca);

  const fimCta = falar('cta', troca + 0.05);
  const marca = criar(palco, {
    ...{ classe: 'abs', left: 0, top: 1405, width: 1080, textAlign: 'center' },
    html: pecas.palavra({ altura: 84 }),
  });

  tl.from(marca, { autoAlpha: 0, y: 40, duration: 0.5, ease: 'power3.out' }, troca + 0.3);
  tl.to(cam, { zoom: 0.285, duration: 3, ease: 'sine.out' }, em + 1.3);

  // O convite já é título: a legenda cobre só o resto.
  const convidou = falas.pop();
  const legenda = pecas.legenda(palco, { top: 1365, cor: '#9db4ff' });

  legenda.style.fontSize = '46px';
  falas.push(convidou);

  return fimCta + 1.5;
}
