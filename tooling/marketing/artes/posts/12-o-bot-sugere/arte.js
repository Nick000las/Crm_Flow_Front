/** @file Post 12: uma lupa sobre o botão que decide se a sugestão do bot acontece. */
const LARGURA_DA_FOTO = 3060;
const LUPA = { x: 390, y: 690, lado: 560 };
/** Centro do botão Aprovar na foto e quanto a lupa aumenta. */
const ALVO = { x: 2130, y: 474, escala: 0.86 };

export const laminas = [
  ({ palco, pecas }) => {
    palco.style.background = '#dcd3ff';

    pecas.frase(palco, 'O bot sugere.|Você decide.', {
      left: 90,
      top: 80,
      width: 940,
      fontSize: 140,
    });

    pecas.foto(palco, 'e7-post-12-acao', {
      largura: 990,
      altura: 215,
      left: 90,
      top: 480,
    });

    const { x, y, lado } = LUPA;

    pecas.criar(palco, {
      classe: 'abs',
      left: 0,
      top: 0,
      html: `<svg width="1080" height="1350" viewBox="0 0 1080 1350"><path d="M${x + lado * 0.86} ${y + lado * 0.86}L1100 1370" stroke="#0f1b33" stroke-width="92" stroke-linecap="round"/></svg>`,
    });

    const lente = pecas.criar(palco, {
      classe: 'abs',
      left: x,
      top: y,
      width: lado,
      height: lado,
      borderRadius: '50%',
      overflow: 'hidden',
      background: '#fbfcfe',
    });

    const largura = LARGURA_DA_FOTO * ALVO.escala;

    pecas.foto(lente, 'e7-post-12-acao', {
      largura,
      altura: 666 * ALVO.escala,
      left: lado / 2 - ALVO.x * ALVO.escala,
      top: lado / 2 - ALVO.y * ALVO.escala,
      boxShadow: 'none',
    });

    pecas.criar(palco, {
      classe: 'abs',
      left: x - 14,
      top: y - 14,
      width: lado + 28,
      height: lado + 28,
      borderRadius: '50%',
      border: '30px solid #0f1b33',
      boxShadow: '0 40px 80px -30px rgb(15 27 51 / 60%)',
    });

    pecas.criar(palco, {
      classe: 'abs txt',
      html: 'Demonstração<br>em ambiente<br>de teste',
      left: 90,
      top: 1150,
      font: "500 34px/1.25 'Inter'",
    });
  },
];
