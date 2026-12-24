/** @file Capa do Reel "Orçamento dentro do negócio": o arquivo que nunca é o último. */
const TINTA = '#0f1b33';
const FOLHAS = [
  { nome: 'final', top: 880, left: 60, giro: -7 },
  { nome: 'final mesmo', top: 1160, left: 190, giro: 5 },
  { nome: 'final 2 (usar)', top: 1430, left: 110, giro: -3 },
];

export const laminas = [
  ({ palco, pecas }) => {
    const { criar, frase } = pecas;

    palco.style.background = '#12a594';

    frase(palco, 'Qual deles|o cliente|recebeu?', {
      left: 80,
      top: 330,
      width: 920,
      fontSize: 150,
      color: TINTA,
      textWrap: 'nowrap',
    });

    FOLHAS.forEach(({ nome, top, left, giro }) => {
      const folha = criar(palco, {
        classe: 'abs',
        left,
        top,
        width: 860,
        height: 1000,
        borderRadius: 16,
        background: '#fff',
        rotate: `${giro}deg`,
        boxShadow: '0 30px 60px -26px rgb(15 27 51 / 60%)',
      });

      criar(folha, {
        classe: 'abs txt',
        html: 'Orçamento',
        left: 60,
        top: 40,
        font: "600 50px/1 'Plus Jakarta Sans'",
        letterSpacing: '-0.03em',
        color: '#5c6a85',
      });

      criar(folha, {
        classe: 'abs txt',
        html: nome,
        left: 56,
        top: 98,
        font: "700 124px/1 'Plus Jakarta Sans'",
        letterSpacing: '-0.05em',
        color: TINTA,
        whiteSpace: 'nowrap',
      });
    });
  },
];
