/**
 * @file Capa do Reel "Segunda, oito da manhã": o relógio gigante com o sol nascendo atrás.
 */
export const laminas = [
  ({ palco, pecas }) => {
    const { criar, frase } = pecas;

    palco.style.background = '#0f1b33';

    criar(palco, {
      classe: 'abs',
      left: 620,
      top: 540,
      width: 360,
      height: 360,
      borderRadius: '50%',
      background: '#f2665c',
    });

    ['8h', '07'].forEach((texto, i) =>
      criar(palco, {
        classe: 'abs txt',
        html: texto,
        left: 70,
        top: 270 + i * 500,
        width: 950,
        color: '#fff',
        font: "700 600px/500px 'Plus Jakarta Sans'",
        letterSpacing: '-0.05em',
        fontVariantNumeric: 'tabular-nums',
        whiteSpace: 'nowrap',
      }),
    );

    frase(palco, 'A segunda do Marcos,|duas vezes.', {
      left: 84,
      top: 1370,
      width: 920,
      fontSize: 88,
      color: '#fff',
    });
  },
];
