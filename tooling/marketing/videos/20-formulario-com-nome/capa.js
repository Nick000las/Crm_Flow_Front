/** @file Capa do Reel "Formulário com nome": o link endereçado a uma pessoa só. */
export const laminas = [
  ({ palco, pecas }) => {
    palco.style.background = '#12a594';

    pecas.criar(palco, {
      classe: 'abs',
      html: 'Olá,<br>Vanessa.',
      left: 60,
      top: 330,
      font: "700 232px/0.98 'Plus Jakarta Sans'",
      letterSpacing: '-0.05em',
      color: '#0f1b33',
    });

    const faixa = pecas.criar(palco, {
      classe: 'abs',
      left: 0,
      top: 1010,
      width: 1080,
      height: 910,
      background: '#0f1b33',
    });

    pecas.frase(faixa, 'Um formulário|com o nome|do seu cliente.', {
      left: 76,
      top: 90,
      width: 960,
      fontSize: 118,
      color: '#fff',
    });
  },
];
