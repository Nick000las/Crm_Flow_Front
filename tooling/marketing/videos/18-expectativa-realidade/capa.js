/** @file Capa do Reel "Expectativa e realidade": letra fina em cima, letra pesada desabando embaixo. */
export const laminas = [
  ({ palco, pecas }) => {
    const { criar } = pecas;

    palco.style.background = '#f4f6fa';

    criar(palco, {
      classe: 'abs',
      left: 0,
      top: 960,
      width: 1080,
      height: 960,
      background: '#0f1b33',
    });

    criar(palco, {
      classe: 'abs txt',
      html: 'Reunião de vendas',
      left: 84,
      top: 360,
      font: "600 76px/1 'Plus Jakarta Sans'",
      letterSpacing: '-0.03em',
      color: '#0f1b33',
    });

    criar(palco, {
      classe: 'abs txt',
      html: 'Expectativa',
      left: 78,
      top: 690,
      font: "300 176px/1 'Plus Jakarta Sans'",
      letterSpacing: '-0.05em',
      color: '#0f1b33',
    });

    const palavra = criar(palco, {
      classe: 'abs txt',
      html: 'Realidade',
      left: 70,
      top: 1040,
      font: "800 204px/1 'Plus Jakarta Sans'",
      letterSpacing: '-0.05em',
      color: '#fff',
      whiteSpace: 'nowrap',
    });
    const quedas = {
      1: [30, 9],
      3: [60, -16],
      5: [28, 10],
      6: [90, 24],
      7: [44, -14],
      8: [520, 74],
    };

    pecas.letras(palavra).forEach((letra, i) => {
      const [y, giro] = quedas[i] ?? [0, 0];

      letra.style.transform = `translate(${i === 8 ? -70 : 0}px, ${y}px) rotate(${giro}deg)`;
      letra.style.color = i === 8 ? '#f2665c' : '';
    });
  },
];
