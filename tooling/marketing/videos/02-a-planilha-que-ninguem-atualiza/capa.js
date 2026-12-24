/**
 * @file Capa do Reel "A planilha que ninguém atualiza": a frase mora em uma célula, com as notas que
 * se acumularam em volta.
 */
export const laminas = [
  ({ palco, pecas }) => {
    const { criar, frase } = pecas;

    palco.style.background =
      'repeating-linear-gradient(0deg, transparent 0 138px, #dcc48a 138px 140px), repeating-linear-gradient(90deg, transparent 0 358px, #dcc48a 358px 360px), #f4dca0';

    const celula = criar(palco, {
      classe: 'abs',
      left: 60,
      top: 560,
      width: 960,
      height: 560,
      background: '#fff',
      border: '10px solid #2d5bff',
    });

    criar(celula, {
      classe: 'abs',
      right: -24,
      bottom: -24,
      width: 38,
      height: 38,
      background: '#2d5bff',
      border: '6px solid #fff',
    });

    frase(celula, 'A planilha|que ninguém|atualiza.', {
      left: 56,
      top: 62,
      width: 840,
      fontSize: 132,
    });

    [
      ['ok??', 120, 410, -5],
      ['ver com Rafael?', 470, 1190, 3],
      ['ligar seg', 90, 1330, -3],
    ].forEach(([texto, left, top, giro]) =>
      criar(palco, {
        classe: 'abs txt',
        html: texto,
        left,
        top,
        padding: '22px 40px 26px',
        background: '#f5a623',
        color: '#0f1b33',
        font: "600 64px 'Inter'",
        letterSpacing: '-0.03em',
        whiteSpace: 'nowrap',
        rotate: `${giro}deg`,
      }),
    );
  },
];
