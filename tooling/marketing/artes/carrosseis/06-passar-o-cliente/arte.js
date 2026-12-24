/**
 * @file Carrossel "O vendedor mudou. O cliente não recomeça.": uma diagonal única atravessa as sete
 * lâminas. Em cima, quem sai (Tinta); embaixo, quem chega (branco). O bastão cruza a divisa em cada
 * corte, passando de um para o outro.
 */
import { COR, corpo, desenho, titulo } from '../texto.js';

const QUEDA = 1350 / 7;
/** Altura da divisa em x (0 a 1080) na lâmina i. */
const divisa = (i, x) => 1350 - QUEDA * (i + x / 1080);
const ANGULO = (Math.atan(QUEDA / 1080) * 180) / Math.PI;

function fundo(palco, i) {
  palco.style.background = COR.branco;

  const bastao = (corte) =>
    `<g transform="translate(${(corte - i) * 1080} ${divisa(corte, 0)}) rotate(${-ANGULO})">
       <rect x="-150" y="-29" width="300" height="58" rx="29" fill="${COR.turquesa}"/>
     </g>`;

  desenho(
    palco,
    `<path d="M0 0 H1080 V${divisa(i, 1080)} L0 ${divisa(i, 0)} Z" fill="${COR.tinta}"/>` +
      (i > 0 ? bastao(i) : '') +
      (i < 6 ? bastao(i + 1) : ''),
  );
}

export const laminas = [
  ({ palco }) => {
    fundo(palco, 0);

    titulo(palco, 'O vendedor mudou.|O cliente vai contar tudo de novo?', {
      fontSize: 128,
      color: '#fff',
    });

    corpo(palco, 'Cinco passos para passar a carteira sem perder a conversa.', {
      top: 830,
      width: 760,
      fontSize: 50,
      color: COR.claro,
    });
  },
  ({ palco }) => {
    fundo(palco, 1);
    titulo(palco, 'Escreva o que o cadastro não conta.', { fontSize: 116, color: '#fff' });

    corpo(
      palco,
      'O que já foi prometido.<br>O que deu errado e foi resolvido.<br>Quem atende e quem decide.',
      {
        top: 540,
        fontSize: 52,
        lineHeight: 1.6,
        color: '#fff',
      },
    );
  },
  ({ palco, pecas }) => {
    fundo(palco, 2);
    titulo(palco, 'Deixe na ficha, e não em um áudio.', { fontSize: 108, color: '#fff' });

    pecas.foto(palco, 'e8-historico', {
      largura: 912,
      altura: 500,
      left: 84,
      top: 524,
      recorte: { x: 48, y: 1428, w: 1344 },
    });

    corpo(palco, 'Ficha do lead no Matiz, com dados fictícios.', { top: 1196, fontSize: 40 });
  },
  ({ palco }) => {
    fundo(palco, 3);
    titulo(palco, 'Quem sai apresenta quem chega.', { fontSize: 116, color: '#fff' });

    corpo(
      palco,
      '“Fábio, a partir de segunda quem cuida da sua conta é a Bianca. Ela já sabe do teste das pastilhas e liga na quinta.”',
      { top: 870, width: 880, fontSize: 52, color: COR.tinta },
    );
  },
  ({ palco }) => {
    fundo(palco, 4);
    titulo(palco, 'Quem chega já sabe.', { fontSize: 124, color: '#fff' });

    corpo(palco, 'Sai <s>“Me conta como funciona aí?”</s>', { top: 700, width: 900, fontSize: 48 });

    corpo(palco, '“Vi que as pastilhas novas foram para teste na terça. Como foi na usinagem?”', {
      top: 850,
      width: 900,
      fontSize: 64,
      fontWeight: 600,
      lineHeight: 1.24,
      color: COR.tinta,
    });
  },
  ({ palco }) => {
    fundo(palco, 5);
    titulo(palco, 'Confira depois de uma semana.', { top: 480, fontSize: 116 });

    corpo(
      palco,
      'Todo cliente tem responsável?<br>Todo negócio tem próxima data?<br>Todos sabem o nome novo?',
      {
        top: 860,
        fontSize: 52,
        lineHeight: 1.6,
      },
    );
  },
  ({ palco, pecas }) => {
    fundo(palco, 6);
    titulo(palco, 'Férias também contam.', { top: 330, fontSize: 132 });

    corpo(palco, 'Mande para quem vai cobrir a sua carteira na próxima folga.', {
      top: 690,
      width: 860,
      fontSize: 56,
      fontWeight: 600,
      lineHeight: 1.26,
      color: COR.tinta,
    });

    pecas.criar(palco, {
      classe: 'abs',
      left: 84,
      top: 1160,
      html: pecas.logotipo({ altura: 92, ponto: COR.turquesa }),
    });
  },
];
