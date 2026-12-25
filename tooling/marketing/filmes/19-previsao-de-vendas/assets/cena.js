/* global NARRA, gsap */
/* eslint-disable no-unused-vars -- peças usadas pelo index.html */
/* Apoio dos filmes 18 e 19: cenas em camadas, câmera por componente e trocas de texto. */
const $ = (s, d = document) => d.querySelector(s),
  $$ = (s, d = document) => [...d.querySelectorAll(s)];
const em = (...a) => NARRA.em(...a);
/** Caixa de `el` dentro de `mundo`, em px do próprio mundo (medir antes de aplicar câmera). */
const caixa = (el, mundo) => {
  const a = (typeof el === 'string' ? $(el, mundo) : el).getBoundingClientRect(),
    b = mundo.getBoundingClientRect();

  return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height };
};
/** Câmera: leva a caixa `c` (px do mundo) para a largura/posição pedida no quadro. */
const foco = (c, { w, s, x, y, baixo }) => {
  const k = s || w / c.w;

  return {
    scale: k,
    x: x - c.x * k,
    y: baixo !== undefined ? baixo - (c.y + c.h) * k : y - c.y * k,
  };
};
/** Caixa do quadro depois da câmera `cam`. */
const noQuadro = (c, cam) => ({
  x: cam.x + c.x * cam.scale,
  y: cam.y + c.y * cam.scale,
  w: c.w * cam.scale,
  h: c.h * cam.scale,
});
const recorte = (r, raio = 30) =>
  `inset(${r.y}px ${1080 - r.x - r.w}px ${1920 - r.y - r.h}px ${r.x}px round ${raio}px)`;
const CHEIO = 'inset(0px 0px 0px 0px round 0px)';

function apoio(tl) {
  const entra = (p, t, passo = 0.07) =>
    tl.fromTo(
      p,
      { opacity: 0, filter: 'blur(8px)' },
      { opacity: 1, filter: 'blur(0px)', duration: 0.16, stagger: passo },
      t,
    );
  const sobe = (p, t) =>
    tl.fromTo(
      p,
      { yPercent: 120 },
      { yPercent: 0, duration: 0.55, stagger: 0.08, ease: 'power4.out' },
      t,
    );
  const sai = (p, t) =>
    tl.to(p, { opacity: 0, filter: 'blur(8px)', duration: 0.18, ease: 'power2.in' }, t);
  const vis = (s, t) => tl.set(s, { autoAlpha: 1 }, t);
  const some = (s, t) => tl.set(s, { autoAlpha: 0 }, t);
  /** Troca o texto de um elemento no instante `t`: o antigo sobe, o novo chega de baixo. `lado`: left | right. */
  const troca = (el, valores, lado = 'left') => {
    if (typeof el === 'string') {
      el = $(el);
    }

    const de = el.textContent;
    const todos = [de, ...valores.map((v) => v[0])];

    el.innerHTML = `<span style="display:inline-grid;overflow:hidden">${todos.map((v) => `<span style="grid-area:1/1;justify-self:${lado === 'left' ? 'start' : lado === 'right' ? 'end' : 'center'};white-space:nowrap">${v}</span>`).join('')}</span>`;

    const f = [...el.firstChild.children];

    gsap.set(f.slice(1), { autoAlpha: 0 });

    valores.forEach(([, t, d = 0.3], i) => {
      tl.to(f[i], { yPercent: -80, autoAlpha: 0, duration: d * 0.55, ease: 'power2.in' }, t);

      tl.fromTo(
        f[i + 1],
        { yPercent: 80, autoAlpha: 0 },
        { yPercent: 0, autoAlpha: 1, duration: d, ease: 'power3.out', immediateRender: false },
        t + d * 0.4,
      );
    });
  };
  const clique = (c, t) =>
    tl
      .to(c, { scale: 0.84, transformOrigin: '0 0', duration: 0.08, ease: 'power2.out' }, t)
      .to(c, { scale: 1, duration: 0.14, ease: 'power2.out' }, t + 0.1);

  return { entra, sobe, sai, vis, some, troca, clique };
}
