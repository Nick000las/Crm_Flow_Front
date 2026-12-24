/** @file Capa do Reel "Antes da ligação": o cronômetro parado em 15 segundos. */
export const laminas = [
  ({ palco, pecas }) => {
    const { criar, frase } = pecas;

    palco.style.background = '#0f1b33';
    criar(palco, { tag: 'style', html: '#palco .titulo, #palco .txt { word-spacing: 0.08em }' });

    criar(palco, {
      classe: 'abs',
      html: '15',
      left: 0,
      top: 330,
      width: 1080,
      textAlign: 'center',
      font: "700 860px/0.9 'Plus Jakarta Sans'",
      letterSpacing: '-0.07em',
      textIndent: '-0.07em',
      color: '#f2665c',
    });

    frase(palco, 'segundos antes|da ligação', {
      left: 78,
      top: 1220,
      width: 940,
      fontSize: 126,
      color: '#fff',
    });
  },
];
