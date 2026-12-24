/** @file Capa do Reel "O bot pede licença": o rascunho pronto, parado, e o botão à espera. */
export const laminas = [
  ({ palco, pecas }) => {
    palco.style.background = '#0f1b33';

    pecas.frase(palco, 'O bot escreveu.|Ninguém|*enviou* ainda.', {
      ...{ left: 90, top: 400, width: 920, fontSize: 126, lineHeight: 1.02, color: '#fff' },
      '--destaque': '#7f9cff',
    });

    const cartao = pecas.criar(palco, {
      ...{ classe: 'abs txt', left: 90, top: 880, width: 900, height: 470, borderRadius: 48 },
      ...{ background: '#fff', color: '#0f1b33', padding: '56px 60px' },
      html: 'Dá, sim. A gente divide a entrega em duas etapas<i></i>',
      font: "600 62px/1.24 'Plus Jakarta Sans'",
    });

    Object.assign(cartao.querySelector('i').style, {
      ...{ display: 'inline-block', width: '7px', height: '60px', marginLeft: '8px' },
      ...{ background: '#2d5bff', verticalAlign: '-10px' },
    });

    pecas.criar(palco, {
      ...{ classe: 'abs txt', html: 'Aprovar', left: 150, top: 1194, width: 320, height: 104 },
      ...{ borderRadius: 30, background: '#2d5bff', color: '#fff', textAlign: 'center' },
      font: "600 50px/104px 'Inter'",
    });
  },
];
