/**
 * @file Capa do Reel "Arrastou, andou": um cartão no meio do gesto.
 */
export const laminas = [
  ({ palco, pecas }) => {
    const { criar, frase } = pecas;

    palco.style.background = '#3fae5a';

    [0, 1, 2].forEach((i) =>
      criar(palco, {
        classe: 'abs',
        left: 40 + i * 110,
        top: 1010 + i * 26,
        width: 640,
        height: 300,
        borderRadius: 44,
        border: '6px dashed rgb(15 27 51 / 35%)',
        rotate: `${-2 - i * 2}deg`,
      }),
    );

    const cartao = criar(palco, {
      classe: 'abs',
      left: 370,
      top: 1080,
      width: 640,
      height: 300,
      padding: '44px 48px',
      borderRadius: 44,
      background: '#fff',
      rotate: '-8deg',
      boxShadow: '0 50px 90px -20px rgb(15 27 51 / 45%)',
    });

    criar(cartao, {
      classe: 'txt',
      html: 'Contrato anual<br>de suprimentos',
      font: "600 62px/1.12 'Inter'",
      letterSpacing: '-0.03em',
    });

    frase(palco, 'Arrastou,|andou.', {
      left: 80,
      top: 420,
      width: 940,
      fontSize: 212,
      color: '#0f1b33',
    });
  },
];
