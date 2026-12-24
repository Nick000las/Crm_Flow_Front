/** @file Teclas gigantes do Reel 10, vistas de frente. `apertar` afunda e solta no tempo pedido. */

export function tecla(pecas, pai, { texto, x, y, w, h, letra, canto = 88 }) {
  const { criar } = pecas;
  const base = criar(pai, {
    ...{ classe: 'abs', left: x, top: y, width: w, height: h, borderRadius: canto },
    ...{ background: '#050a15', boxShadow: '0 0 0 3px #26375a, 0 70px 90px -30px #000' },
  });
  const tampa = criar(base, {
    ...{ classe: 'abs', left: 0, top: -34, width: w, height: h, borderRadius: canto },
    ...{ background: 'linear-gradient(#2a3d66, #1b2a4a 70%)' },
    boxShadow: 'inset 0 4px 0 #4a6296, inset 0 -10px 0 #121d36, 0 34px 0 -2px #0b1428',
  });
  const face = criar(tampa, {
    ...{ classe: 'abs txt', html: texto, left: 0, top: 0, width: w, height: h - 10 },
    ...{ display: 'grid', placeItems: 'center', color: '#fff', letterSpacing: '-0.04em' },
    font: `600 ${letra}px 'Plus Jakarta Sans'`,
  });

  return {
    base,
    tampa,
    face,
    apertar(tl, t, { solta = 0.14 } = {}) {
      tl.to(tampa, { y: 30, duration: 0.06, ease: 'power3.in' }, t - 0.06);

      tl.to(
        tampa,
        {
          boxShadow: 'inset 0 4px 0 #a9bcff, inset 0 -10px 0 #1f45d6, 0 4px 0 -2px #0b1428',
          backgroundImage: 'linear-gradient(#5b80ff, #2d5bff 70%)',
          duration: 0.04,
        },
        t - 0.04,
      );

      if (solta) {
        tl.to(tampa, { y: 0, duration: 0.18, ease: 'power3.out' }, t + solta);
      }
    },
  };
}
