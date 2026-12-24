/** @file Post 13: a etiqueta da roupa que não serve em ninguém. */
const trama = `repeating-linear-gradient(45deg, rgb(15 27 51 / 9%) 0 5px, transparent 5px 13px),
  repeating-linear-gradient(-45deg, rgb(255 255 255 / 12%) 0 4px, transparent 4px 13px)`;

export const laminas = [
  ({ palco, pecas }) => {
    palco.style.background = `${trama}, #f2665c`;

    pecas.criar(palco, {
      classe: 'abs',
      left: 150,
      top: 0,
      width: 780,
      height: 870,
      background: '#fff',
      boxShadow: '0 36px 60px -24px rgb(15 27 51 / 55%)',
    });

    pecas.criar(palco, {
      classe: 'abs',
      left: 0,
      top: 0,
      html: `<svg width="1080" height="1350" viewBox="0 0 1080 1350" fill="none">
        <path d="M0 74H1080" stroke="#0f1b33" stroke-width="9" stroke-dasharray="40 24" stroke-linecap="round"/>
        <path d="M212 690H868" stroke="#0f1b33" stroke-width="5"/>
        <g stroke="#0f1b33" stroke-width="8" stroke-linecap="round" stroke-linejoin="round">
          <g transform="translate(212 732)"><path d="M4 10L16 82H84L96 10"/><path d="M0 0L100 92M100 0L0 92"/></g>
          <g transform="translate(400 732)"><path d="M50 4L98 86H2z"/><path d="M0 0L100 92M100 0L0 92"/></g>
          <g transform="translate(588 732)"><rect x="6" y="4" width="88" height="82"/><circle cx="50" cy="45" r="30"/><path d="M0 0L100 92M100 0L0 92"/></g>
          <g transform="translate(768 732)"><circle cx="50" cy="45" r="43"/><path d="M0 0L100 92M100 0L0 92"/></g>
        </g>
      </svg>`,
    });

    pecas.criar(palco, {
      classe: 'abs titulo',
      html: 'CRM<br>tamanho<br>único',
      left: 206,
      top: 150,
      fontSize: 158,
      lineHeight: 1,
    });

    pecas.criar(palco, {
      classe: 'abs titulo',
      html: 'Aperta onde você vende.<br>Sobra onde não importa.',
      left: 90,
      top: 976,
      fontSize: 76,
    });

    pecas.criar(palco, {
      classe: 'abs',
      left: 90,
      top: 1212,
      html: pecas.palavra({ altura: 56 }),
    });
  },
];
