/** @file Capa do Reel "Três erros do funil": a etapa que esconde os negócios, riscada no quadro. */
export const laminas = [
  ({ palco, pecas }) => {
    palco.style.background = '#fff';

    pecas.frase(palco, '“Em andamento”|é *esconderijo.*', {
      left: 80,
      top: 350,
      width: 920,
      fontSize: 116,
      fontWeight: 700,
      textWrap: 'nowrap',
    });

    const riscar = (d, espessura, cor = '#0f1b33') =>
      pecas.traco(palco, d, { cor, espessura, z: 1 }).setAttribute('stroke-dashoffset', '0');
    const linhas = Array.from({ length: 9 }, (_, i) => {
      const y = 780 + i * 80;

      return `${i ? 'L' : 'M'}${i % 2 ? 905 : 165} ${y}L${i % 2 ? 165 : 905} ${y + 26}`;
    }).join('');

    riscar('M92 712Q540 700 990 710Q982 1130 992 1512Q540 1522 100 1510Q90 1100 98 694', 13);
    riscar(linhas, 108);

    for (const [x, y, r] of [
      [300, 890, 42],
      [730, 980, 42],
      [420, 1160, 42],
      [790, 1280, 42],
      [270, 1360, 42],
    ]) {
      for (const lado of [-1, 1]) {
        pecas.criar(palco, {
          classe: 'abs',
          left: x + lado * r * 1.25 - r * 0.62,
          top: y - r,
          width: r * 1.24,
          height: r * 2,
          borderRadius: '50%',
          background: '#fff',
          zIndex: 3,
        });
      }
    }
  },
];
