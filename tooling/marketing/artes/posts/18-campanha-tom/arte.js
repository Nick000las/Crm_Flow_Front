/**
 * @file Campanha 18, reutilizável: cartela de tinta com os tons de uma cor só. Para outra versão,
 * troque `TONS` (do claro ao escuro) e os segmentos.
 */
const TONS = [
  ['#d9d0fe', '#0f1b33', 'Distribuidora'],
  ['#b3a1fb', '#0f1b33', 'Agência'],
  ['#7a5af8', '#ffffff', 'Serviços técnicos'],
  ['#4a2fc4', '#ffffff', 'Software'],
];

export const laminas = [
  ({ palco, pecas }) => {
    palco.style.background = '#fff';

    TONS.forEach(([cor, texto, segmento], i) => {
      pecas.criar(palco, {
        classe: 'abs',
        html: `<span class="txt" style="font:600 54px 'Plus Jakarta Sans';letter-spacing:-.03em">${segmento}</span>`,
        left: 0,
        top: i * 190,
        width: 1080,
        height: 191,
        padding: '0 90px 34px',
        display: 'flex',
        alignItems: 'flex-end',
        background: cor,
        color: texto,
      });
    });

    pecas.frase(palco, 'Cada negócio|tem o seu tom.', {
      left: 90,
      top: 828,
      width: 920,
      fontSize: 132,
    });

    pecas.criar(palco, {
      classe: 'abs',
      left: 90,
      top: 1190,
      html: pecas.logotipo({ altura: 84, ponto: '#7a5af8' }),
    });

    pecas.criar(palco, {
      classe: 'abs txt',
      html: 'Seu jeito de vender.',
      left: 540,
      top: 1204,
      width: 450,
      textAlign: 'right',
      font: "500 44px/56px 'Inter'",
      letterSpacing: '-0.02em',
    });
  },
];
