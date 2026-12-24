/** @file Post 08: a folha do orçamento entra em cena e a marca que aparece é a do cliente. */
export const laminas = [
  ({ palco, pecas }) => {
    palco.style.background = '#12a594';

    pecas.frase(palco, 'Aqui, a logo|é a sua.', { left: 90, top: 80, width: 900, fontSize: 148 });

    pecas.criar(palco, {
      classe: 'abs txt',
      html: 'O orçamento sai em PDF,<br>com a marca da sua empresa.',
      left: 90,
      top: 430,
      font: "600 46px/1.3 'Inter'",
      letterSpacing: '-0.02em',
    });

    pecas.foto(palco, 'e7-post-08-pdf', {
      largura: 2060,
      altura: 1100,
      left: 90,
      top: 722,
      transformOrigin: '0 0',
      transform: 'rotate(-5deg)',
      borderRadius: 8,
    }).firstChild.style.borderRadius = '8px';
  },
];
