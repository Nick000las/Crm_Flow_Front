/** @file Capa do Reel "O Kanban da equipe": depois da faixa Ganhou, a pergunta na diagonal. */
export const laminas = [
  ({ palco, pecas }) => {
    const { criar, frase } = pecas;

    palco.style.background = '#f4f6fa';
    criar(palco, { tag: 'style', html: '#palco .titulo, #palco .txt { word-spacing: 0.08em }' });

    const faixa = (texto, top, fundo, cor) =>
      criar(palco, {
        classe: 'abs',
        html: texto,
        left: -200,
        top,
        width: 1480,
        paddingLeft: 280,
        background: fundo,
        color: cor,
        font: "600 200px/330px 'Plus Jakarta Sans'",
        letterSpacing: '-0.045em',
        whiteSpace: 'nowrap',
        transform: 'rotate(-8deg)',
      });

    faixa('Ganhou.', 380, '#3fae5a', '#0f1b33');
    faixa('E agora?', 712, '#0f1b33', '#ffffff');

    frase(palco, 'A entrega também|tem quadro', {
      left: 80,
      top: 1260,
      width: 940,
      fontSize: 100,
    });
  },
];
