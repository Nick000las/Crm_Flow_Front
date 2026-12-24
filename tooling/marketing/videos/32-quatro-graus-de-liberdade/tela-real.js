/**
 * @file O visor cresce até virar a tela real em que a empresa escolhe o nível de cada ação. No fim, a
 * tela se recolhe e vira o ponto azul da marca.
 */
import { b, CENTRO } from './medidas.js';

const CLARO = '#eef2f9';
const AZUL = '#2d5bff';
const linha = (y, h = 150) => ({ x: 3, y: y - 40, w: 345, h });
/** O bloco Agenda inteiro, da primeira à última linha. */
const BLOCO = { x: 0, y: 148, w: 480, h: 524 };

export function telaReal({ palco, tl, pecas, som, aoQuadro, mesa, roda }) {
  const { criar, frase } = pecas;
  const abre = b(5) - 0.6;
  const fecha = b(8) - 0.35;
  const claro = criar(palco, { classe: 'camada', background: CLARO, zIndex: 5 });
  const furo = { r: 0, ...CENTRO };

  aoQuadro(() => {
    claro.style.visibility = furo.r > 0 ? 'visible' : 'hidden';
    claro.style.clipPath = `circle(${furo.r}px at ${furo.x}px ${furo.y}px)`;
  });

  tl.to(roda, { autoAlpha: 0, duration: 0.2 }, abre);
  tl.to(mesa, { scale: 3, duration: 0.6, ease: 'expo.in' }, abre);
  tl.set(furo, { r: 350 }, abre);
  tl.to(furo, { r: 1500, duration: 0.6, ease: 'expo.in' }, abre);
  tl.set(mesa, { autoAlpha: 0 }, b(5) + 0.1);
  som('sopro_longo', abre, 0.55);

  // A tela real, uma linha por vez
  const titulo = frase(claro, 'Uma escolha|para cada ação.', {
    ...{ left: 90, top: 222, width: 900, fontSize: 100, lineHeight: 1, janela: true },
  });
  const tela = pecas.tela(claro, 'e6-32-autonomia', {
    ...{ moldura: 'solta', largura: 900, altura: 980, x: 90, y: 446 },
  });
  const toca = b(5) + 0.35;
  const quando = (marca) => toca + tela.marca(marca).t;

  tl.from(
    titulo.palavras,
    { yPercent: 125, duration: 0.5, stagger: 0.06, ease: 'expo.out' },
    b(5) - 0.05,
  );

  tl.from(tela.el, { y: 700, duration: 0.7, ease: 'expo.out' }, b(5) - 0.05);
  tela.camera(0, 0, linha(194, 250), { folga: 1 });
  tela.tocar(toca, { ate: 5.4 });
  tela.camera(quando('consultar-pronto') + 0.1, 0.6, linha(301, 250), { folga: 1 });
  tela.camera(quando('reservar-pronto') + 0.1, 0.6, linha(515, 250), { folga: 1 });
  tela.camera(quando('remarcar-pronto') + 0.35, 1, BLOCO, { folga: 1 });

  ['consultar', 'reservar', 'remarcar', 'cancelar'].forEach((nome, i) => {
    const aro = tela.contorno(nome, { cor: AZUL, espessura: 3, folga: 5, raio: 12 });
    const t = quando('remarcar-pronto') + 1.4 + i * 0.22;

    tl.set(aro, { autoAlpha: 0 }, 0);
    tl.fromTo(aro, { autoAlpha: 0, scale: 1.06 }, { autoAlpha: 1, scale: 1, duration: 0.18 }, t);
    som('interruptor', t, 0.5);
  });

  const aviso = criar(claro, {
    ...{ classe: 'abs txt', html: 'Demonstração em ambiente de teste' },
    ...{ left: 90, top: 1446, width: 900, textAlign: 'center', color: '#46536e' },
    font: "500 36px 'Inter'",
  });

  tl.from(aviso, { autoAlpha: 0, duration: 0.3 }, b(5) + 0.4);

  // A tela se recolhe no ponto do símbolo
  const lado = 340;
  const simbolo = { x: 540 - lado / 2, y: 440 };
  const ponto = {
    x: simbolo.x + ((45.25 - 4) / 56) * lado,
    y: simbolo.y + ((20.25 - 4) / 56) * lado,
    r: (5 / 56) * lado,
  };

  tl.to(furo, { ...ponto, duration: 0.8, ease: 'expo.inOut' }, fecha);
  tl.to([titulo.el, tela.el, aviso], { autoAlpha: 0, duration: 0.25 }, fecha + 0.2);
  tl.to(claro, { backgroundColor: AZUL, duration: 0.4 }, fecha + 0.25);
  som('sopro_curto', fecha + 0.15, 0.5);
  som('plim', fecha + 0.8, 0.45);

  const marca = criar(palco, {
    ...{ classe: 'abs', left: simbolo.x, top: simbolo.y, zIndex: 4 },
    html: pecas.simbolo({ tamanho: lado, fundo: null, ponto: 'transparent' }),
  });

  tl.set(marca, { autoAlpha: 0 }, 0);
  tl.set(marca, { autoAlpha: 1 }, fecha + 0.3);

  tl.from(
    marca.querySelectorAll('.barra'),
    { scaleY: 0, transformOrigin: '50% 100%', duration: 0.6, stagger: 0.08, ease: 'back.out(1.6)' },
    fecha + 0.5,
  );

  const final = frase(palco, 'Quem gira o botão|é *você.*', {
    ...{ left: 60, top: 880, width: 960, fontSize: 104, textAlign: 'center', color: '#fff' },
    ...{ janela: true, zIndex: 6, '--destaque': '#7f9cff' },
  });

  tl.set(final.el, { autoAlpha: 0 }, 0);
  tl.set(final.el, { autoAlpha: 1 }, fecha + 0.7);

  tl.from(
    final.palavras,
    { yPercent: 125, duration: 0.55, stagger: 0.07, ease: 'expo.out' },
    fecha + 0.7,
  );

  const nome = criar(palco, {
    ...{ classe: 'abs', left: 0, top: 1190, width: 1080, textAlign: 'center', zIndex: 6 },
    html: pecas.palavra({ altura: 110, cor: '#ffffff' }),
  });

  tl.from(nome, { autoAlpha: 0, y: 30, duration: 0.5, ease: 'power3.out' }, b(9) - 0.7);
}
