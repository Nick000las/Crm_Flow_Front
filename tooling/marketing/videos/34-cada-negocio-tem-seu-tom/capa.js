/** @file Capa do Reel "Cada negócio tem seu tom": o caminhão com a roda na cor do negócio. */
import { caminhao } from './cenarios.js';

export const laminas = [
  ({ palco, pecas }) => {
    const roda = { x: 520, y: 1180, r: 92 };

    palco.style.background = '#e3f3f1';

    pecas.frase(palco, 'Cada negócio|tem o seu tom.', {
      left: 90,
      top: 340,
      width: 920,
      fontSize: 132,
    });

    const desenho = caminhao(palco, pecas.criar, roda);

    desenho.tracos.forEach((traco) => traco.setAttribute('stroke-dashoffset', 0));

    pecas.criar(palco, {
      classe: 'abs',
      left: roda.x - roda.r,
      top: roda.y - roda.r,
      width: roda.r * 2,
      height: roda.r * 2,
      borderRadius: '50%',
      background: '#12a594',
    });
  },
];
