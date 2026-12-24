/**
 * @file Capa do Reel "O molde". O que importa fica no miolo de 1080×1440, que é o recorte da grade
 * do perfil.
 */
export const laminas = [
  ({ palco, pecas }) => {
    palco.style.background = '#0f1b33';

    pecas.frase(palco, 'Nenhuma empresa|vende *igual*|a outra.', {
      left: 90,
      top: 420,
      width: 900,
      fontSize: 116,
      color: '#fff',
      '--destaque': '#7d9bff',
    });

    pecas.criar(palco, {
      classe: 'abs',
      left: 330,
      top: 1090,
      width: 420,
      height: 210,
      border: '8px dashed #f2665c',
      borderRadius: 46,
    });

    pecas.criar(palco, {
      classe: 'abs txt',
      html: 'Visita técnica',
      left: 170,
      top: 1000,
      width: 740,
      height: 200,
      borderRadius: 46,
      background: '#fff',
      color: '#0f1b33',
      display: 'grid',
      placeItems: 'center',
      font: "600 88px 'Plus Jakarta Sans'",
      letterSpacing: '-0.03em',
      transform: 'rotate(-6deg)',
    });

    pecas.criar(palco, {
      classe: 'abs',
      left: 90,
      top: 1500,
      html: pecas.logotipo({ altura: 84, escuro: true }),
    });
  },
];
