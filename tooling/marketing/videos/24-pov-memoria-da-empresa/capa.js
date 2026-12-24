/** @file Capa do Reel "POV: a memória da empresa é você": a órbita cheia em volta do ponto. */
import { RESTO } from './cena.js';

export const laminas = [
  ({ palco, pecas }) => {
    const aneis = Array.from({ length: 12 }, (_, i) => 200 + i * 80);
    const pincel = document.createElement('canvas').getContext('2d');

    pincel.font = "600 46px 'Plus Jakarta Sans'";

    // Só frases inteiras em cada volta; a sobra vira espaço entre as letras.
    const texto = (i, volta) => {
      let linha = '';

      for (let j = 0; j < 14; j += 1) {
        const maior = `${linha}${RESTO[(i * 5 + j) % RESTO.length]} · `;

        if (pincel.measureText(maior).width < volta * 1.03) {
          linha = maior;
        }
      }

      return linha.replaceAll(' ', '\u00a0');
    };

    pecas.criar(palco, { classe: 'abs', left: 0, top: 0 }).innerHTML =
      `<svg width="1080" height="1920" font-family="Plus Jakarta Sans" font-weight="600" font-size="46" fill="#0f1b33">
      ${aneis
        .map(
          (r, i) => `<g transform="rotate(${i * 47} 540 1160)">
          <path id="a${i}" fill="none" d="M540 ${1160 - r} a${r} ${r} 0 1 1 -0.1 0"/>
          <text><textPath href="#a${i}" textLength="${2 * Math.PI * r - 2}">${texto(i, 2 * Math.PI * r)}</textPath></text></g>`,
        )
        .join('')}
      <circle cx="540" cy="1160" r="96" fill="#f2665c"/></svg>`;

    const faixa = pecas.criar(palco, {
      classe: 'abs',
      left: 0,
      top: 300,
      width: 1080,
      height: 500,
      background: '#0f1b33',
    });

    pecas.frase(faixa, 'POV: a memória|da empresa|é você.', {
      left: 80,
      top: 48,
      width: 960,
      fontSize: 122,
      color: '#fff',
    });
  },
];
