/** @file Post 02: tipografia pura. A promessa se repete e apaga; a data fica. */
const REPETICOES = [1, 0.62, 0.4, 0.26, 0.17];

export const laminas = [
  ({ palco, pecas }) => {
    palco.style.background = '#0f1b33';
    palco.style.color = '#fff';

    REPETICOES.forEach((opacity, i) => {
      pecas.criar(palco, {
        classe: 'abs titulo',
        html: 'semana que vem',
        left: 84,
        top: 72 + i * 130,
        fontSize: 120,
        whiteSpace: 'nowrap',
        opacity,
      });
    });

    pecas.criar(palco, {
      classe: 'abs titulo',
      html: 'terça,<br>14h',
      left: 80,
      top: 726,
      fontSize: 232,
      lineHeight: 1.01,
      letterSpacing: '-0.05em',
      color: '#2fd0bd',
    });

    pecas.criar(palco, {
      classe: 'abs txt',
      html: 'Só uma destas é data.',
      left: 90,
      top: 1222,
      font: "500 48px/1.3 'Inter'",
    });

    pecas.criar(palco, {
      classe: 'abs',
      left: 916,
      top: 1212,
      html: pecas.simbolo({ tamanho: 74, fundo: '#fff', barras: '#0f1b33', ponto: '#12a594' }),
    });
  },
];
