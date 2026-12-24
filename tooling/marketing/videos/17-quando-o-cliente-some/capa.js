/** @file Capa do Reel "Quando o cliente some": um balão que promete e outro que não chega. */
export const laminas = [
  ({ palco, pecas }) => {
    const { criar, frase } = pecas;

    palco.style.background = '#2d5bff';

    criar(palco, {
      classe: 'abs txt',
      html: 'Te retorno<br>amanhã.',
      left: 80,
      top: 370,
      padding: '50px 62px 60px',
      borderRadius: '80px 80px 80px 20px',
      background: '#fff',
      color: '#0f1b33',
      font: "600 118px/1.1 'Plus Jakarta Sans'",
      letterSpacing: '-0.035em',
    });

    const espera = criar(palco, {
      classe: 'abs',
      left: 80,
      top: 770,
      width: 270,
      height: 150,
      borderRadius: '75px 75px 75px 20px',
      background: '#fff',
    });

    [0, 1, 2].forEach((i) =>
      criar(espera, {
        classe: 'abs',
        left: 60 + i * 56,
        top: 57,
        width: 36,
        height: 36,
        borderRadius: '50%',
        background: ['#0f1b33', '#5c6a85', '#a9b4c8'][i],
      }),
    );

    frase(palco, 'O cliente sumiu?|3 mensagens|prontas', {
      left: 80,
      top: 1080,
      width: 940,
      fontSize: 122,
      color: '#fff',
      textWrap: 'nowrap',
    });
  },
];
