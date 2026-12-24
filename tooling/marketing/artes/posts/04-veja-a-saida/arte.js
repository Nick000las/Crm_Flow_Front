/** @file Post 04: a porta de saída, com a planilha indo embora pela mão do dono. */
export const laminas = [
  ({ palco, pecas }) => {
    palco.style.background = '#3fae5a';

    pecas.criar(palco, {
      classe: 'abs',
      left: 0,
      top: 0,
      html: `<svg width="1080" height="1350" viewBox="0 0 1080 1350" fill="none">
        <path d="M0 1240H1080V1350H0z" fill="#0f1b33"/>
        <path d="M486 560H966V1240H486z" fill="#0f1b33"/>
        <path d="M520 594H932V1240H520z" fill="#fff"/>
        <path d="M520 1240H932L1080 1350H330z" fill="#fff"/>
        <path d="M932 560H966L1080 508V1350L932 1240z" fill="#0f1b33"/>
        <circle cx="1040" cy="945" r="15" fill="#3fae5a"/>
        <g stroke="#0f1b33" stroke-width="14" stroke-linecap="round" stroke-linejoin="round">
          <path d="M170 930H760"/><path d="M660 826L764 930L660 1034"/>
        </g>
        <g transform="translate(96 800)">
          <rect width="300" height="260" rx="22" fill="#fff" stroke="#0f1b33" stroke-width="14"/>
          <path d="M0 78H300M0 140H300M0 200H300M104 0V260M202 0V260" stroke="#0f1b33" stroke-width="9"/>
        </g>
      </svg>`,
    });

    pecas.frase(palco, 'Antes de entrar,|veja a saída.', {
      left: 90,
      top: 84,
      width: 900,
      fontSize: 118,
    });

    pecas.criar(palco, {
      classe: 'abs txt',
      html: 'No Matiz, o proprietário exporta<br>os leads em planilha.',
      left: 90,
      top: 374,
      font: "600 46px/1.3 'Inter'",
      letterSpacing: '-0.02em',
    });
  },
];
