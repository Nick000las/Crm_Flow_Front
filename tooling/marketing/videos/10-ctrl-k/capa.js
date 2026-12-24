/** @file Capa do Reel "Ctrl+K": as duas teclas ocupam o miolo inteiro. */
import { tecla } from './teclas.js';

export const laminas = [
  ({ palco, pecas }) => {
    palco.style.background = '#0b1428';

    pecas.frase(palco, 'Pare de procurar|a tela.', {
      ...{ left: 90, top: 330, width: 900, fontSize: 104, color: '#fff' },
    });

    tecla(pecas, palco, { texto: 'Ctrl', x: 90, y: 660, w: 900, h: 360, letra: 220 });

    const k = tecla(pecas, palco, { texto: 'K', x: 90, y: 1090, w: 900, h: 480, letra: 370 });

    k.tampa.style.background = 'linear-gradient(#5b80ff, #2d5bff 70%)';

    k.tampa.style.boxShadow =
      'inset 0 4px 0 #a9bcff, inset 0 -10px 0 #1f45d6, 0 34px 0 -2px #0b1428';
  },
];
