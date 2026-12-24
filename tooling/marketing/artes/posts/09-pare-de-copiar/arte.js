/** @file Post 09: o botão da ficha tão perto que o telefone nem cabe mais. */
const SETA = `<svg width="190" height="216" viewBox="0 0 22 25"><path d="M2 1.5v18.2l4.9-4.3 3 7 3.4-1.5-3-6.8h6.6z" fill="#0f1b33" stroke="#fff" stroke-width="1.3" stroke-linejoin="round"/></svg>`;

export const laminas = [
  ({ palco, pecas }) => {
    pecas.frase(palco, 'Pare de|copiar|telefone.', {
      left: 90,
      top: 76,
      width: 900,
      fontSize: 176,
    });

    pecas.criar(palco, {
      classe: 'abs',
      left: 0,
      top: 700,
      width: 1080,
      height: 380,
      background: '#fff',
    });

    pecas.foto(palco, 'e7-post-09-telefone', {
      largura: 1006,
      altura: 186,
      recorte: { x: 520, y: 0, w: 1168 },
      left: 0,
      top: 797,
      borderRadius: 0,
      boxShadow: 'none',
    });

    pecas.criar(palco, {
      classe: 'abs',
      left: 318,
      top: 770,
      width: 684,
      height: 240,
      border: '14px solid #3fae5a',
      borderRadius: 60,
    });

    pecas.criar(palco, { classe: 'abs', html: SETA, left: 820, top: 930, zIndex: 3 });

    pecas.criar(palco, {
      classe: 'abs txt',
      html: 'Um toque na ficha<br>abre a conversa.',
      left: 90,
      top: 1122,
      font: "600 48px/1.25 'Inter'",
      letterSpacing: '-0.02em',
    });

    pecas.criar(palco, {
      classe: 'abs txt',
      html: 'Demonstração em ambiente de teste',
      left: 90,
      top: 1266,
      color: '#3b4a63',
      font: "500 30px/1.2 'Inter'",
    });
  },
];
