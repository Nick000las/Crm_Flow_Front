/** @file Capa do Reel "Quem pega o lead novo": a bolinha parada na bifurcação. */
import { RAIAS, trajeto } from './cena.js';

export const laminas = [
  ({ palco, pecas }) => {
    pecas.frase(palco, 'Quem ficou com|esse *lead novo?*', {
      left: 80,
      top: 330,
      width: 960,
      fontSize: 118,
      '--destaque': '#7a5af8',
    });

    const camadas = [
      ['#ccd4e4', 96],
      ['#fff', 84],
    ];
    const trilhos = pecas.criar(palco, { classe: 'abs', left: 0, top: 0 });

    trilhos.innerHTML = `<svg width="1080" height="1920" fill="none" style="overflow:visible">
      <g transform="translate(-378 -270) scale(1.7)">
        ${camadas.map(([cor, largura]) => RAIAS.map(({ x }) => `<path d="${trajeto(x)}" stroke="${cor}" stroke-width="${largura}" stroke-linecap="round"/>`).join('')).join('')}
        <circle cx="540" cy="760" r="35" fill="#7a5af8"/>
      </g></svg>`;
  },
];
