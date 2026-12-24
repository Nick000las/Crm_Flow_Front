/** @file Capa do Reel "Só o CNPJ": o número enche a grade do perfil. */
export const laminas = [
  ({ palco, pecas }) => {
    palco.style.background = '#2d5bff';

    pecas.criar(palco, {
      classe: 'abs',
      html: '99.<br>345.<br>678/<br>0001–<br>73',
      left: 56,
      top: 290,
      font: "700 300px/0.79 'Plus Jakarta Sans'",
      letterSpacing: '-0.055em',
      color: '#fff',
    });

    pecas.criar(palco, {
      classe: 'abs txt',
      html: 'Só o CNPJ já basta.',
      left: 76,
      top: 1510,
      font: "600 84px/1.2 'Plus Jakarta Sans'",
      letterSpacing: '-0.03em',
      color: '#fff',
    });
  },
];
