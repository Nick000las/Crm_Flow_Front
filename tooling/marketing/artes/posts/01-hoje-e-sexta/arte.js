/** @file Post 01: o combinado era quinta, e a folha do calendário já virou. */
const folha = (dia, cor, corpo = 190, furos = '#0f1b33') => `
  <div style="height:150px;background:${cor};display:flex;justify-content:space-between;padding:44px 120px 0">
    <i style="width:34px;height:62px;border-radius:17px;background:${furos}"></i>
    <i style="width:34px;height:62px;border-radius:17px;background:${furos}"></i>
  </div>
  <div style="height:360px;display:grid;place-items:center;font:700 ${corpo}px/1 'Plus Jakarta Sans';letter-spacing:-.055em;padding-bottom:26px">${dia}</div>`;

export const laminas = [
  ({ palco, pecas }) => {
    pecas.frase(palco, '“Me liga|na quinta.”', { left: 90, top: 84, width: 900, fontSize: 148 });

    pecas.criar(palco, {
      classe: 'abs',
      html: folha('quinta', '#c9d1de', 158, 'none'),
      left: 540,
      top: 700,
      width: 640,
      background: '#e4e9f1',
      color: '#8b98ae',
      borderRadius: 34,
      overflow: 'hidden',
      transform: 'rotate(13deg)',
    });

    pecas.criar(palco, {
      classe: 'abs',
      html: folha('sexta', '#f2665c'),
      left: 90,
      top: 460,
      width: 640,
      background: '#fff',
      borderRadius: 34,
      overflow: 'hidden',
      transform: 'rotate(-3deg)',
      boxShadow: '0 50px 90px -40px rgb(15 27 51 / 50%)',
    });

    pecas.criar(palco, {
      classe: 'abs txt',
      html: 'No Matiz, isso<br>vira tarefa com data.',
      left: 90,
      top: 1150,
      width: 640,
      font: "500 48px/1.3 'Inter'",
      letterSpacing: '-0.02em',
    });
  },
];
