/** @file Capa do Reel "O previsto e o que aconteceu": as duas barras lado a lado, sem o número. */
export const laminas = [
  ({ palco, pecas }) => {
    const { criar, frase } = pecas;

    palco.style.background = '#f4f6fa';

    frase(palco, 'Previsto.|E o que|*aconteceu.*', {
      ...{ left: 80, top: 330, width: 960, fontSize: 156, '--destaque': '#12a594' },
      ...{ lineHeight: 1.04, letterSpacing: '-0.045em' },
    });

    const previsto = criar(palco, {
      ...{
        classe: 'abs',
        left: 90,
        top: 940,
        width: 435,
        height: 980,
        background: '#2d5bff14',
        borderRadius: '16px 16px 0 0',
      },
    });

    previsto.innerHTML =
      '<svg width="435" height="1000"><rect x="5" y="5" width="425" height="1100" rx="12" fill="none" stroke="#0f1b33" stroke-width="8" stroke-dasharray="28 19"/></svg>';

    criar(palco, {
      ...{ classe: 'abs', left: 555, top: 1030, width: 435, height: 890 },
      ...{ background: '#12a594', borderRadius: '16px 16px 0 0' },
    });
  },
];
