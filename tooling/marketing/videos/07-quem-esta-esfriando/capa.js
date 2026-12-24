/** @file Capa do Reel "Quem está esfriando": o cartão imóvel, com o âmbar já no fim. */
export const laminas = [
  ({ palco, pecas }) => {
    const { criar, frase } = pecas;

    palco.style.background = '#0f1b33';

    [1000, 1420].forEach((y, linha) => {
      for (let n = -1; n < 3; n += 1) {
        criar(palco, {
          ...{ classe: 'abs', left: n * 430 + 60 + linha * 170, top: y, width: 390, height: 150 },
          ...{ borderRadius: 30, background: '#1c2a47' },
        });
      }
    });

    frase(palco, 'Parado há|*14 dias.*|E ninguém viu.', {
      ...{ left: 80, top: 400, width: 940, fontSize: 142, color: '#fff', '--destaque': '#f5a623' },
    });

    const cartao = criar(palco, {
      ...{ classe: 'abs', left: 80, top: 1180, width: 920, height: 212, borderRadius: 34 },
      ...{ background: '#2a3a5c', overflow: 'hidden', boxShadow: '0 40px 80px -10px #000b' },
    });

    criar(cartao, {
      ...{ classe: 'abs', left: 0, bottom: 0, width: 920, height: 30, background: '#f5a623' },
    });

    criar(cartao, {
      ...{ classe: 'abs txt', html: 'Bancada industrial', left: 46, top: 50, color: '#fff' },
      font: "600 78px 'Plus Jakarta Sans'",
      letterSpacing: '-0.03em',
    });
  },
];
