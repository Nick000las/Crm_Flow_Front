/** @file Capa do Reel "O desconto parou aqui": o número passou da linha. */
export const laminas = [
  ({ palco, pecas }) => {
    const { criar, frase } = pecas;

    palco.style.background = '#0f1b33';

    frase(palco, 'Até onde vai|o desconto?', {
      left: 80,
      top: 330,
      width: 920,
      fontSize: 136,
      color: '#fff',
      textWrap: 'nowrap',
    });

    criar(palco, {
      classe: 'abs',
      left: 0,
      top: 760,
      width: 1080,
      height: 1160,
      background: '#f2665c',
    });

    criar(palco, {
      classe: 'abs txt',
      html: '18<span style="font-size:.5em;letter-spacing:0">%</span>',
      left: 0,
      top: 860,
      width: 1080,
      textAlign: 'center',
      font: "800 680px/1 'Plus Jakarta Sans'",
      letterSpacing: '-0.07em',
      color: '#0f1b33',
      whiteSpace: 'nowrap',
    });
  },
];
