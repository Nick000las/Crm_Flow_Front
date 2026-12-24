/** @file Capa do Reel "Planilha entra": as 14 colunas em tiras e a faixa com a frase. */
import { COLUNAS } from './cena.js';

export const laminas = [
  ({ palco, pecas }) => {
    const passo = 1080 / COLUNAS.length;

    COLUNAS.forEach(({ nome, fala }, i) => {
      const cai = fala !== undefined;
      const tira = pecas.criar(palco, {
        classe: 'abs',
        left: i * passo,
        top: cai ? 90 + (i % 3) * 60 : 0,
        width: passo,
        height: 1920,
        background: cai ? '#eef1f7' : '#d3eeda',
        borderRight: '2px solid #cfd7e6',
      });

      pecas.criar(tira, {
        classe: 'abs',
        html: nome,
        left: passo / 2,
        top: 860,
        whiteSpace: 'nowrap',
        transformOrigin: '0 0',
        transform: 'rotate(-90deg) translateY(-50%)',
        font: "600 62px/1 'Plus Jakarta Sans'",
        letterSpacing: '-0.03em',
        color: cai ? '#7b8aa5' : '#0f1b33',
      });
    });

    const faixa = pecas.criar(palco, {
      classe: 'abs',
      left: 0,
      top: 1010,
      width: 1080,
      height: 560,
      background: '#0f1b33',
    });

    pecas.frase(faixa, '14 colunas|na planilha.|Só *6 servem.*', {
      left: 80,
      top: 58,
      width: 960,
      fontSize: 134,
      color: '#fff',
      '--destaque': '#7fd393',
    });
  },
];
