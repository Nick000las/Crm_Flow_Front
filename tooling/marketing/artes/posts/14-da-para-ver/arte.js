/** @file Post 14: o mesmo fio, embolado e depois em etapas. */
const ETAPAS = ['Contato', 'Visita', 'Proposta', 'Ganhou'];

/** Fio embolado: curva suave por pontos sorteados, que termina no começo da linha reta. */
function embolado(sorteio) {
  const pontos = [[-40, 520]];

  for (let i = 0; i < 34; i += 1) {
    const volta = i * 2.2 + sorteio() * 1.7;
    const raio = 0.45 + sorteio() * 0.55;

    pontos.push([540 + Math.cos(volta) * 370 * raio, 306 + Math.sin(volta) * 236 * raio]);
  }

  pontos.push([930, 420], [960, 600], [700, 640], [250, 640], [130, 730]);

  return pontos.slice(1, -1).reduce(
    (d, [x, y], i) => {
      const [px, py] = pontos[i];
      const [nx, ny] = pontos[i + 2];
      const [ax, ay] = pontos[Math.max(0, i - 1)];
      const c1 = [px + (x - ax) / 6, py + (y - ay) / 6];
      const c2 = [x - (nx - px) / 6, y - (ny - py) / 6];

      return `${d}C${[...c1, ...c2, x, y].map((n) => n.toFixed(1)).join(' ')}`;
    },
    `M${pontos[0].join(' ')}`,
  );
}

export const laminas = [
  ({ palco, pecas }) => {
    const fio = embolado(pecas.sorteio(11));
    const x = (i) => 130 + i * 262;

    pecas.criar(palco, {
      classe: 'abs',
      left: 0,
      top: 0,
      html: `<svg width="1080" height="1350" viewBox="0 0 1080 1350" fill="none">
        <path d="${fio}C180 640 130 680 130 745V780H1120" stroke="#2d5bff" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>
        ${ETAPAS.map((_, i) => `<circle cx="${x(i)}" cy="780" r="25" fill="${i === 3 ? '#2d5bff' : '#f4f6fa'}" stroke="#2d5bff" stroke-width="13"/>`).join('')}
      </svg>`,
    });

    ETAPAS.forEach((etapa, i) => {
      pecas.criar(palco, {
        classe: 'abs txt',
        html: etapa,
        left: i ? x(i) : 90,
        top: 826,
        transform: i ? 'translateX(-50%)' : '',
        font: "600 42px/1.2 'Inter'",
        letterSpacing: '-0.02em',
      });
    });

    pecas.frase(palco, 'Sua venda já tem|um caminho. Falta|dar para ver.', {
      left: 90,
      top: 948,
      width: 940,
      fontSize: 102,
    });

    pecas.criar(palco, {
      classe: 'abs',
      left: 916,
      top: 1204,
      html: pecas.simbolo({ tamanho: 74 }),
    });
  },
];
