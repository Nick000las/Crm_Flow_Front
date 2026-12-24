/** @file Post 07: cartão de bolso para recortar, com três perguntas para antes do orçamento. */
const PERGUNTAS = ['Quem mais decide?', 'Para quando precisa?', 'Como resolve isso hoje?'];

export const laminas = [
  ({ palco, pecas }) => {
    palco.style.background = '#7a5af8';

    pecas.criar(palco, {
      classe: 'abs',
      left: 70,
      top: 90,
      width: 940,
      height: 1090,
      background: '#fff',
    });

    pecas.criar(palco, {
      classe: 'abs',
      left: 0,
      top: 0,
      html: `<svg width="1080" height="1350" viewBox="0 0 1080 1350" fill="none">
        <path d="M900 1180H1010V90H70V1180H726" stroke="#0f1b33" stroke-width="7" stroke-dasharray="30 22"/>
        <g transform="translate(830 1180)" stroke="#0f1b33" stroke-width="13" stroke-linecap="round">
          <path d="M22 30L-80 -34M22 -30L-80 34"/>
          <circle cx="54" cy="-46" r="30"/><circle cx="54" cy="46" r="30"/>
        </g>
      </svg>`,
    });

    pecas.frase(palco, 'Antes do|orçamento,|pergunte:', {
      left: 136,
      top: 142,
      width: 800,
      fontSize: 126,
    });

    PERGUNTAS.forEach((pergunta, i) => {
      pecas.criar(palco, {
        classe: 'abs txt',
        html: pergunta,
        left: 136,
        top: 640 + i * 158,
        width: 808,
        paddingTop: 38,
        borderTop: '5px solid #0f1b33',
        font: "600 66px/1.2 'Plus Jakarta Sans'",
        letterSpacing: '-0.03em',
      });
    });

    pecas.criar(palco, {
      classe: 'abs txt',
      html: 'Recorte. Ou salve.',
      left: 70,
      top: 1234,
      color: '#fff',
      font: "600 48px/1.3 'Inter'",
      letterSpacing: '-0.02em',
    });
  },
];
