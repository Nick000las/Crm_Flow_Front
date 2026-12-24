/**
 * @file Carrossel "Quantos azuis cabem em azul?": círculos centrados nos cortes, cada um em um tom.
 * Onde dois se encontram nasce um terceiro. O fundo vai do branco à Tinta.
 */
import { COR, corpo, desenho, titulo } from '../texto.js';

/** Tons do Azul Matiz, do mais claro ao mais fundo; o de índice `i` fica no corte entre `i` e `i+1`. */
const TONS = ['#e3eaff', '#c4d2ff', '#97afff', '#6286ff', '#2d5bff', '#1f41bd', '#172b6e'];

function circulos(palco, i) {
  const raio = 640;
  const centro = 1290;

  desenho(
    palco,
    `<defs><clipPath id="c${i}"><circle cx="0" cy="${centro}" r="${raio}"/></clipPath></defs>
     <circle cx="0" cy="${centro}" r="${raio}" fill="${TONS[i]}"/>
     <circle cx="1080" cy="${centro}" r="${raio}" fill="${TONS[i + 1]}"/>
     <circle cx="1080" cy="${centro}" r="${raio}" fill="${TONS[Math.min(i + 2, 6)]}" clip-path="url(#c${i})"/>`,
  );
}

export const laminas = [
  ({ palco }) => {
    palco.style.background = COR.branco;
    circulos(palco, 0);
    titulo(palco, 'Quantos azuis cabem em *azul?*', { fontSize: 136 });
  },
  ({ palco }) => {
    palco.style.background = COR.branco;
    circulos(palco, 1);
    titulo(palco, 'Cada um deles é um matiz.', { fontSize: 120 });

    corpo(palco, 'A nuance de uma cor. O tom muda, e ela continua sendo ela.', {
      top: 390,
      width: 800,
      fontSize: 48,
    });
  },
  ({ palco }) => {
    palco.style.background = COR.nevoa;
    circulos(palco, 2);
    titulo(palco, 'Vender também tem tom.', { fontSize: 114, top: 76 });

    [
      ['A distribuidora', 'manda amostra.'],
      ['A agência', 'apresenta ideia.'],
      ['A assistência técnica', 'faz visita.'],
      ['O software', 'mostra a tela.'],
    ].forEach(([quem, faz], i) =>
      corpo(palco, `${quem} <b style="font-weight:700">${faz}</b>`, {
        top: 346 + i * 64,
        fontSize: 48,
        color: COR.tinta,
      }),
    );
  },
  ({ palco }) => {
    palco.style.background = COR.nevoa;
    circulos(palco, 3);
    titulo(palco, 'Mas o sistema costuma vir em um tom só.', { fontSize: 108 });

    corpo(palco, 'E a empresa passa a vender do jeito que a tela permite.', {
      top: 468,
      width: 860,
      fontSize: 48,
    });
  },
  ({ palco }) => {
    palco.style.background = COR.tinta;
    circulos(palco, 4);
    titulo(palco, 'O Matiz parte do seu.', { fontSize: 128, color: '#fff' });

    corpo(
      palco,
      'A base é firme. Por cima vão as suas etapas, os seus campos e as suas palavras.',
      { top: 396, width: 900, fontSize: 48, color: '#fff' },
    );
  },
  ({ palco, pecas }) => {
    palco.style.background = COR.tinta;
    circulos(palco, 5);

    pecas.criar(palco, {
      classe: 'abs',
      left: 84,
      top: 110,
      html: pecas.logotipo({ altura: 190, escuro: true }),
    });

    titulo(palco, 'Seu jeito de vender.', { top: 370, fontSize: 88, color: '#fff' });

    corpo(palco, 'Se a sua venda fosse uma cor, que tom ela teria?', {
      top: 900,
      width: 860,
      fontSize: 60,
      fontWeight: 600,
      lineHeight: 1.24,
      color: '#fff',
    });

    corpo(palco, 'Conte nos comentários.', { top: 1090, fontSize: 48, color: '#fff' });
  },
];
