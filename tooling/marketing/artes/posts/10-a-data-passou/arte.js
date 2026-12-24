/** @file Post 10: o total bonito e, por cima dele, o cartão dos atrasados. */
export const laminas = [
  ({ palco, pecas }) => {
    palco.style.background = '#ffdf9e';

    pecas.frase(palco, 'O total é bonito.|A data já passou.', {
      left: 90,
      top: 80,
      width: 920,
      fontSize: 112,
    });

    pecas.foto(palco, 'e7-post-10-total', {
      largura: 1000,
      altura: 440,
      recorte: { x: 2314, y: 8, w: 1140 },
      left: 90,
      top: 388,
    });

    const cartao = pecas.foto(palco, 'e7-post-10-atrasados', {
      largura: 530,
      altura: 511,
      left: 470,
      top: 800,
      transform: 'rotate(4deg)',
    });

    cartao.style.outline = '14px solid #f5a623';

    pecas.criar(palco, {
      classe: 'abs',
      left: 90,
      top: 1100,
      html: pecas.simbolo({ tamanho: 78, ponto: '#f5a623' }),
    });

    pecas.criar(palco, {
      classe: 'abs txt',
      html: 'Dados<br>fictícios',
      left: 90,
      top: 1206,
      color: '#0f1b33',
      font: "500 32px/1.25 'Inter'",
    });
  },
];
