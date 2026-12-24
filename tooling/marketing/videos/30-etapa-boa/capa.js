/** @file Capa do Reel "Etapa boa": a cartela a meio caminho, do vendedor para o cliente. */
export const laminas = [
  ({ palco, pecas }) => {
    const { criar, frase } = pecas;

    palco.style.background = '#f4f6fa';
    criar(palco, { tag: 'style', html: '#palco .titulo, #palco .txt { word-spacing: 0.08em }' });

    frase(palco, 'Como dar nome|às etapas|do *seu* funil', {
      left: 84,
      top: 400,
      width: 940,
      fontSize: 118,
      '--destaque': '#7a5af8',
    });

    const cartela = (texto, top, fundo, extra = {}) =>
      criar(palco, {
        classe: 'abs txt',
        html: texto,
        left: 70,
        top,
        width: 940,
        height: 250,
        borderRadius: 44,
        background: fundo,
        color: '#fff',
        paddingLeft: 52,
        font: "600 80px/250px 'Plus Jakarta Sans'",
        letterSpacing: '-0.035em',
        whiteSpace: 'nowrap',
        ...extra,
      });

    cartela('proposta enviada', 930, '#0f1b33');
    cartela('respondeu à proposta', 1204, '#7a5af8');

    const risco = pecas.traco(palco, 'M 104 1066 C 320 1040, 580 1080, 838 1046', {
      cor: '#f2665c',
      espessura: 16,
    });

    risco.style.strokeDashoffset = 0;
    criar(palco, { classe: 'abs', left: 84, top: 1540, html: pecas.logotipo({ altura: 84 }) });
  },
];
