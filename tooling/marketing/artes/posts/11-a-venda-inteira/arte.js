/** @file Post 11: o quadro real deitado como uma mesa, visto de quem está sentado à frente. */
export const laminas = [
  ({ palco, pecas }) => {
    palco.style.background = '#0f1b33';

    const mesa = pecas.criar(palco, {
      classe: 'abs',
      left: 0,
      top: 430,
      width: 1080,
      height: 920,
      perspective: '1500px',
      perspectiveOrigin: '50% 0%',
    });

    pecas.foto(mesa, 'e7-post-11-quadro', {
      largura: 1900,
      altura: 1300,
      recorte: { x: 540, y: 270, w: 3370 },
      left: -250,
      top: 0,
      transformOrigin: '50% 0%',
      transform: 'rotateX(42deg) rotateZ(-12deg)',
      filter: 'brightness(1.3)',
      boxShadow: '0 0 0 3px rgb(125 155 255 / 45%), 0 80px 160px rgb(0 0 0 / 60%)',
    });

    pecas.frase(palco, 'A venda inteira|*na mesa.*', {
      left: 90,
      top: 80,
      width: 940,
      fontSize: 132,
      color: '#fff',
      '--destaque': '#7d9bff',
    });
  },
];
