/** @file Post 15: a pergunta do dono e os três pontinhos que não terminam. */
export const laminas = [
  ({ palco, pecas }) => {
    palco.style.background = '#f5a623';

    pecas.criar(palco, {
      classe: 'abs titulo',
      html: 'Quanto<br>entra este<br>mês?',
      left: 230,
      top: 90,
      width: 760,
      padding: '56px 64px 70px',
      borderRadius: '72px 72px 18px 72px',
      background: '#0f1b33',
      color: '#fff',
      fontSize: 136,
    });

    const resposta = pecas.criar(palco, {
      classe: 'abs',
      left: 90,
      top: 730,
      width: 520,
      height: 270,
      borderRadius: '72px 72px 72px 18px',
      background: '#fff',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 44,
    });

    [1, 0.55, 0.25].forEach((opacity) => {
      pecas.criar(resposta, {
        width: 82,
        height: 82,
        borderRadius: '50%',
        background: '#0f1b33',
        opacity,
      });
    });

    pecas.criar(palco, {
      classe: 'abs txt',
      html: 'Se a resposta demora, a previsão<br>está na cabeça de alguém.',
      left: 90,
      top: 1130,
      font: "600 50px/1.3 'Inter'",
      letterSpacing: '-0.02em',
    });
  },
];
