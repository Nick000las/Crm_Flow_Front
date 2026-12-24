/**
 * @file Capa do Reel "Seu funil, do seu jeito": o nome da etapa sendo escrito.
 */
export const laminas = [
  ({ palco, pecas }) => {
    const { criar, frase } = pecas;

    palco.style.background = '#fff';

    criar(palco, {
      classe: 'abs',
      left: 84,
      top: 420,
      width: 92,
      height: 92,
      borderRadius: '50%',
      background: '#12a594',
    });

    frase(palco, 'Amostra|na mão|do cliente', {
      left: 78,
      top: 560,
      width: 960,
      fontSize: 188,
    });

    criar(palco, {
      classe: 'abs',
      left: 968,
      top: 1010,
      width: 14,
      height: 190,
      background: '#12a594',
    });

    criar(palco, {
      classe: 'abs txt',
      html: 'Aqui, isto é uma etapa.',
      left: 84,
      top: 1340,
      color: '#3b4a63',
      font: "500 64px 'Inter'",
      letterSpacing: '-0.03em',
    });
  },
];
