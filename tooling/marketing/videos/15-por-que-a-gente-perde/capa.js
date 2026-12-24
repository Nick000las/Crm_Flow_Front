/** @file Capa do Reel "Por que a gente perde": a ficha "Preço" sai da frente do motivo de verdade. */
export const laminas = [
  ({ palco, pecas }) => {
    const { criar, frase } = pecas;

    palco.style.background = '#7a5af8';

    frase(palco, 'Por que você|perdeu?', {
      left: 80,
      top: 330,
      width: 920,
      fontSize: 144,
      fontWeight: 700,
      color: '#fff',
      textWrap: 'nowrap',
    });

    const ficha = (html, giro, onde) => {
      const el = criar(palco, {
        classe: 'abs txt',
        width: 760,
        height: 480,
        borderRadius: 48,
        background: '#fff',
        color: '#0f1b33',
        display: 'flex',
        alignItems: 'center',
        padding: '30px 60px 0',
        font: "700 128px/1.02 'Plus Jakarta Sans'",
        letterSpacing: '-0.04em',
        rotate: `${giro}deg`,
        overflow: 'hidden',
        boxShadow: '0 50px 80px -40px rgb(15 27 51 / 60%)',
        html,
        ...onde,
      });

      criar(el, {
        classe: 'abs',
        left: 0,
        top: 0,
        width: 760,
        height: 34,
        background: '#0f1b33',
      });
    };

    ficha('Prazo de<br>entrega', 5, { left: 230, top: 1175 });
    ficha('<s style="text-decoration-thickness:12px">Preço</s>', -7, { left: 80, top: 760 });
  },
];
