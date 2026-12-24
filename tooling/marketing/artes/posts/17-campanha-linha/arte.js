/**
 * @file Campanha 17, reutilizável: a venda de um segmento como linha de metrô. Para outra versão,
 * troque `LINHA` (nome, cor e cinco paradas).
 */
const LINHA = {
  nome: 'Distribuidora',
  cor: '#12a594',
  paradas: ['Cotação', 'Amostra na mão', 'Pedido mínimo', 'Crédito aprovado', 'Primeira carga'],
};
const PONTOS = [
  [150, 500],
  [150, 640],
  [290, 780],
  [430, 920],
  [430, 1060],
];

export const laminas = [
  ({ palco, pecas }) => {
    palco.style.background = '#fff';

    pecas.criar(palco, {
      classe: 'abs titulo',
      html: `Linha<br>${LINHA.nome}`,
      left: 90,
      top: 80,
      fontSize: 140,
      lineHeight: 1.02,
    });

    pecas.criar(palco, {
      classe: 'abs',
      left: 0,
      top: 0,
      html: `<svg width="1080" height="1350" viewBox="0 0 1080 1350" fill="none">
        <path d="M150 500V612Q150 640 170 660L410 900Q430 920 430 948V1390" stroke="${LINHA.cor}" stroke-width="40" stroke-linecap="round"/>
        ${PONTOS.map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="33" fill="#fff" stroke="#0f1b33" stroke-width="13"/>`).join('')}
      </svg>`,
    });

    LINHA.paradas.forEach((parada, i) => {
      const [x, y] = PONTOS[i];

      pecas.criar(palco, {
        classe: 'abs txt',
        html: parada,
        left: x + 68,
        top: y - 40,
        whiteSpace: 'nowrap',
        font: "600 60px/80px 'Plus Jakarta Sans'",
        letterSpacing: '-0.03em',
      });
    });

    pecas.criar(palco, {
      classe: 'abs txt',
      html: 'E a linha<br>da sua<br>empresa?',
      left: 90,
      top: 1090,
      font: "500 48px/1.3 'Inter'",
      letterSpacing: '-0.02em',
    });

    pecas.criar(palco, {
      classe: 'abs',
      left: 770,
      top: 1212,
      html: pecas.logotipo({ altura: 72, ponto: LINHA.cor }),
    });
  },
];
