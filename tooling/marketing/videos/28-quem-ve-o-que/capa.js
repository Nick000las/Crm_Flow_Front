/** @file Capa do Reel "Quem vê o quê": a mesma ficha partida ao meio, um lado sem um campo. */
export const laminas = [
  ({ palco, pecas }) => {
    const { criar, frase } = pecas;

    palco.style.background = '#f4f6fa';
    criar(palco, { tag: 'style', html: '#palco .titulo, #palco .txt { word-spacing: 0.08em }' });

    criar(palco, {
      classe: 'abs',
      left: 540,
      top: 0,
      width: 540,
      height: 1920,
      background: '#0f1b33',
    });

    const lado = (left, nome, papel, cor, linhas) => {
      criar(palco, {
        classe: 'abs txt',
        html: `${nome}<br><span style="font-weight:500;font-size:46px;opacity:.75">${papel}</span>`,
        left,
        top: 1010,
        color: cor,
        font: "600 80px/1.15 'Plus Jakarta Sans'",
        letterSpacing: '-0.03em',
      });

      linhas.forEach((visivel, i) =>
        criar(palco, {
          classe: 'abs',
          left,
          top: 1220 + i * 108,
          width: 392,
          height: 78,
          borderRadius: 20,
          background: visivel ? (visivel === 2 ? '#f5a623' : cor) : 'transparent',
          opacity: visivel === 1 ? 0.18 : 1,
          border: visivel ? 'none' : `5px dashed ${cor}`,
        }),
      );
    };

    lado(76, 'Marcos', 'Proprietário', '#0f1b33', [1, 2, 1]);
    lado(612, 'Camila', 'Operadora', '#ffffff', [1, 0, 1]);

    const titulo = (cor, corte) =>
      frase(palco, 'Quem vê|o quê na|mesma ficha', {
        left: 76,
        top: 330,
        width: 960,
        fontSize: 146,
        color: cor,
        clipPath: corte,
      });

    titulo('#0f1b33', 'inset(-20% calc(100% - 464px) -20% -20%)');
    titulo('#ffffff', 'inset(-20% -20% -20% 464px)');
  },
];
