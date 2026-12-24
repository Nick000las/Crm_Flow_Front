/** @file Capa do Reel "O vendedor saiu": a cadeira vazia e o crachá, no mesmo traço da cena. */
import { SALA } from './cena.js';

export const laminas = [
  ({ palco, pecas }) => {
    palco.style.background = '#0f1b33';

    pecas.frase(palco, 'Seu vendedor|saiu. E a última|conversa com|o *cliente?*', {
      left: 80,
      top: 300,
      width: 960,
      fontSize: 118,
      color: '#fff',
      '--destaque': '#f5a623',
    });

    const sala = pecas.criar(palco, { classe: 'abs', left: 0, top: 0, html: SALA });

    sala.style.transform = 'translate(-110px, 300px)';
    sala.querySelectorAll('.fone, .ondas').forEach((el) => el.remove());
    sala.querySelectorAll('.nome')[1].remove();
  },
];
