/** @file Post 03: a resposta das 8h30 já está na tela do celular. */
const LARGURA = 872;
const TOPO = 1590;
const escala = LARGURA / 1170;

export const laminas = [
  ({ palco, pecas }) => {
    palco.style.background = '#e7ecff';

    pecas.frase(palco, '8h30. Com|quem você|fala primeiro?', {
      left: 90,
      top: 76,
      width: 900,
      fontSize: 124,
    });

    const celular = pecas.foto(palco, 'e7-post-03-inicio', {
      moldura: 'celular',
      largura: LARGURA,
      altura: 860,
      recorte: { x: 0, y: TOPO, w: 1170 },
      left: 90,
      top: 548,
    });

    pecas.criar(celular, {
      classe: 'abs',
      left: 14 + 30 * escala,
      top: 14 + (1822 - TOPO) * escala,
      width: 1110 * escala,
      height: 170 * escala,
      border: '9px solid #2d5bff',
      borderRadius: 26,
    });
  },
];
