/** @file Capa do Reel "Todo vendedor já disse": a pilha de papéis com o clássico por cima. */
import { papel } from './papeis.js';

export const laminas = [
  ({ palco, pecas }) => {
    palco.style.background = '#f2665c';

    pecas.frase(palco, 'Todo vendedor|já disse:', {
      ...{ left: 80, top: 350, width: 940, fontSize: 132 },
    });

    [
      { tipo: 'guardanapo', x: 60, y: 760, w: 820, h: 700, giro: -9, texto: '' },
      { tipo: 'adesivo', x: 330, y: 760, w: 700, h: 620, giro: 9, texto: '' },
      { tipo: 'caderno', x: 80, y: 760, w: 920, h: 680, giro: -4, texto: '“Vou ligar|amanhã.”' },
    ].forEach(({ giro, ...dados }, i) => {
      const { el } = papel(pecas, palco, { letra: 152, semente: i + 3, ...dados });

      el.style.transform = `rotate(${giro}deg)`;
    });
  },
];
