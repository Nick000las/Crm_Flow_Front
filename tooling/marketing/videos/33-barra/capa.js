/** @file Capa do Reel "Barra": a barra gigante e as quatro teclas. */
export const laminas = [
  ({ palco, pecas }) => {
    palco.style.background = '#eef2f9';

    pecas.criar(palco, {
      ...{ classe: 'abs', left: 640, top: 380, width: 190, height: 1180, borderRadius: 95 },
      ...{ background: '#2d5bff', transform: 'rotate(18deg)' },
    });

    pecas.frase(palco, 'Quatro|teclas.', {
      ...{ left: 90, top: 640, width: 700, fontSize: 176, lineHeight: 1 },
    });

    pecas.frase(palco, 'E a resposta|está escrita.', {
      ...{ left: 90, top: 1040, width: 560, fontSize: 72, lineHeight: 1.12 },
    });
  },
];
