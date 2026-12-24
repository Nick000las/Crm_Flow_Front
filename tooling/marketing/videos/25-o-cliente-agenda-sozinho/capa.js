/** @file Capa do Reel "O cliente agenda sozinho": três toques, três escolhas. */
const ESCOLHAS = ['Visita técnica', 'Terça', '13:00'];

export const laminas = [
  ({ palco, pecas }) => {
    const { criar, frase } = pecas;

    palco.style.background = '#12a594';
    criar(palco, { tag: 'style', html: '#palco .titulo, #palco .txt { word-spacing: 0.08em }' });

    frase(palco, 'O cliente|agenda|sozinho', {
      left: 78,
      top: 300,
      width: 960,
      fontSize: 184,
      lineHeight: 1,
      color: '#0f1b33',
    });

    ESCOLHAS.forEach((texto, i) => {
      const caixa = criar(palco, {
        classe: 'abs txt',
        html: texto,
        left: 78 + i * 74,
        top: 970 + i * 206,
        padding: '34px 56px 42px',
        borderRadius: 40,
        background: i === 2 ? '#0f1b33' : '#ffffff',
        color: i === 2 ? '#ffffff' : '#0f1b33',
        font: "600 88px/1.1 'Plus Jakarta Sans'",
        letterSpacing: '-0.03em',
      });

      if (i === 2) {
        criar(caixa, {
          classe: 'abs',
          right: -78,
          bottom: -62,
          width: 130,
          height: 130,
          borderRadius: 65,
          border: '8px solid #ffffff',
          background: 'rgb(255 255 255 / 35%)',
        });
      }
    });
  },
];
