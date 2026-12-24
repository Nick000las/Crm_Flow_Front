/** @file Capa do Reel "Quatro graus de liberdade": o botão com a trilha parada na aprovação. */
import { desenharBotao } from './botao.js';

export const laminas = [
  ({ palco, pecas }) => {
    palco.style.background = '#0f1b33';

    pecas.frase(palco, 'Quanta liberdade|você dá ao bot?', {
      left: 60,
      top: 300,
      width: 960,
      fontSize: 118,
      textAlign: 'center',
      color: '#fff',
    });

    const botao = desenharBotao(palco, pecas.criar, { x: 540, y: 1120 });

    for (const nome of ['subida', 'equipe', 'vazio']) {
      botao.pega(nome).style.display = 'none';
    }

    botao.pega('bot').setAttribute('cx', -56);
  },
];
