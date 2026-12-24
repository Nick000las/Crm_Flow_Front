/**
 * @file Campanha 16, reutilizável: a frase tem a forma de um funil. Para outra versão, troque
 * `LINHAS` (da mais larga à mais estreita) e a palavra da chamada.
 */
const LINHAS = ['Cada visita, amostra,', 'proposta e ajuste', 'da sua venda', 'em um só', 'funil'];
const PALAVRA = 'FUNIL';
const ALTURA = 156;
const VAO = 12;

export const laminas = [
  ({ palco, pecas }) => {
    palco.style.background = '#2d5bff';

    const topo = 90;
    const largura = (y) => 1000 - (y / (LINHAS.length * (ALTURA + VAO))) * 690;

    const fatias = LINHAS.map((_, i) => {
      const y = i * (ALTURA + VAO);
      const [a, b] = [largura(y) / 2, largura(y + ALTURA) / 2];
      const ultima = i === LINHAS.length - 1;

      return `<path d="M${540 - a} ${topo + y}H${540 + a}L${540 + b} ${topo + y + ALTURA}H${540 - b}z" fill="${ultima ? '#fff' : '#0f1b33'}" fill-opacity="${ultima ? 1 : 0.22 + i * 0.2}" stroke-linejoin="round"/>`;
    }).join('');

    pecas.criar(palco, {
      classe: 'abs',
      left: 0,
      top: 0,
      html: `<svg width="1080" height="1350" viewBox="0 0 1080 1350">${fatias}<circle cx="540" cy="1000" r="34" fill="#fff"/></svg>`,
    });

    LINHAS.forEach((linha, i) => {
      pecas.criar(palco, {
        classe: 'abs titulo',
        html: linha,
        left: 60,
        top: topo + i * (ALTURA + VAO),
        width: 960,
        height: ALTURA,
        display: 'grid',
        placeItems: 'center',
        paddingBottom: 10,
        color: i === LINHAS.length - 1 ? '#2d5bff' : '#fff',
        fontSize: i === LINHAS.length - 1 ? 104 : 84,
        whiteSpace: 'nowrap',
      });
    });

    pecas.criar(palco, {
      classe: 'abs txt',
      html: `Mande <b>${PALAVRA}</b> por mensagem<br>e conte como você vende.`,
      left: 90,
      top: 1100,
      width: 900,
      color: '#fff',
      textAlign: 'center',
      font: "500 52px/1.35 'Inter'",
      letterSpacing: '-0.02em',
    });
  },
];
