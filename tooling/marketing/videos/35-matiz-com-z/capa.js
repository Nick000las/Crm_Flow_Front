/** @file Capa do Reel "Matiz, com z": o fim da palavra em pé e o r caído no chão. */
import { LETRAS } from './letras.js';

export const laminas = [
  ({ palco, pecas }) => {
    pecas.frase(palco, 'É Matiz,|com z.', {
      left: 88,
      top: 300,
      width: 900,
      fontSize: 176,
    });

    pecas.criar(palco, {
      classe: 'abs',
      left: 0,
      top: 0,
      html: `<svg width="1080" height="1920" fill="#0f1b33">
        <g transform="translate(100 1480) scale(1.06) translate(-1861 -746)">
          <path d="${LETRAS.i}"/><path d="${LETRAS.z}"/><circle cx="1915" cy="154" r="73" fill="#2d5bff"/>
        </g>
        <g transform="translate(1022 1480) rotate(90) scale(0.57) translate(-350 -275)">
          <path d="${LETRAS.r}" fill="#8a97ad"/>
        </g>
      </svg>`,
    });
  },
];
