/** @file Post 05: duas etiquetas de preço presas no mesmo cliente. */
const etiqueta = ({ x, y, giro, cor, texto, preco }) => `
  <g transform="translate(${x} ${y}) rotate(${giro})">
    <path d="M0 0L92 -112H610a40 40 0 0 1 40 40V72a40 40 0 0 1-40 40H92z" fill="${cor}"/>
    <circle cx="76" cy="0" r="21" fill="#fff"/>
    <text x="142" y="42" fill="${texto}" font-family="Plus Jakarta Sans" font-weight="700" font-size="116" letter-spacing="-5">${preco}</text>
  </g>`;

export const laminas = [
  ({ palco, pecas }) => {
    palco.style.background = '#fff';

    pecas.frase(palco, 'Mesmo cliente.|Dois vendedores.|Dois preços.', {
      left: 90,
      top: 84,
      width: 900,
      fontSize: 112,
    });

    pecas.criar(palco, {
      classe: 'abs',
      left: 0,
      top: 0,
      html: `<svg width="1080" height="1350" viewBox="0 0 1080 1350" fill="none">
        <g stroke="#0f1b33" stroke-width="7" stroke-linecap="round">
          <path d="M150 610C180 670 220 690 290 700"/>
          <path d="M150 610C105 770 150 890 264 954"/>
        </g>
        <circle cx="150" cy="610" r="26" fill="#0f1b33"/>
        ${etiqueta({ x: 216, y: 690, giro: 8, cor: '#7a5af8', texto: '#fff', preco: 'R$ 8.900' })}
        ${etiqueta({ x: 192, y: 936, giro: 13, cor: '#0f1b33', texto: '#fff', preco: 'R$ 7.400' })}
      </svg>`,
    });

    pecas.criar(palco, {
      classe: 'abs txt',
      html: 'O Matiz avisa quando<br>o lead parece repetido.',
      left: 90,
      top: 1180,
      font: "500 46px/1.3 'Inter'",
      letterSpacing: '-0.02em',
    });
  },
];
