/** @file Capa do Reel "Nove mensagens para uma reunião": o 9 em tela cheia, com a conversa por cima. */
const CONVERSA = [
  ['nos', 'Que dia fica bom?', 470],
  ['nos', 'Às 14h?', 640],
  ['nos', 'E às 16h?', 810],
];

export const laminas = [
  ({ palco, pecas }) => {
    const { criar, frase } = pecas;

    palco.style.background = '#0f1b33';
    criar(palco, { tag: 'style', html: '#palco .titulo, #palco .txt { word-spacing: 0.08em }' });

    criar(palco, {
      classe: 'abs',
      html: '9',
      left: 40,
      top: 90,
      font: "700 1100px/1 'Plus Jakarta Sans'",
      letterSpacing: '-0.06em',
      color: '#2d5bff',
    });

    frase(palco, 'mensagens|para marcar|uma reunião', {
      left: 76,
      top: 1140,
      width: 940,
      fontSize: 136,
      color: '#fff',
    });

    for (const [de, texto, top] of CONVERSA) {
      const nosso = de === 'nos';

      criar(palco, {
        classe: 'abs txt',
        html: texto,
        top,
        [nosso ? 'right' : 'left']: 76,
        padding: '22px 38px 28px',
        borderRadius: nosso ? '44px 44px 12px 44px' : '44px 44px 44px 12px',
        background: nosso ? '#ffffff' : '#34466b',
        color: nosso ? '#0f1b33' : '#ffffff',
        font: '500 58px/1.2 Inter',
        letterSpacing: '-0.02em',
      });
    }
  },
];
