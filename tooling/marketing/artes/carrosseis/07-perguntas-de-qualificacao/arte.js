/**
 * @file Carrossel "Tem interesse?": pergunta na Névoa, leitura da resposta em um balão que passa de
 * uma lâmina para a outra. O ponto da interrogação rola por cima do balão e conta as perguntas.
 */
import { bloco, COR, corpo, desenho, titulo } from '../texto.js';

const BALAO = 780;

function pergunta(i, texto, mostra, fontSize = 128) {
  return ({ palco, pecas }) => {
    const x = 84 + (i - 1) * 198;

    // Sobra do balão anterior, que termina aqui.
    bloco(palco, 0, BALAO, 40, 486, COR.tinta, { borderRadius: '0 36px 36px 0' });
    bloco(palco, 64, BALAO, 1016, 486, COR.tinta, { borderRadius: '60px 0 0 60px' });
    titulo(palco, texto, { fontSize, lineHeight: 1.06 });

    corpo(palco, 'O que a resposta mostra', {
      top: BALAO + 86,
      left: 128,
      width: 860,
      fontSize: 40,
      color: '#5fd6c8',
    });

    corpo(palco, mostra, {
      top: BALAO + 156,
      left: 128,
      width: 850,
      fontSize: 48,
      color: '#fff',
    });

    pecas.criar(palco, {
      classe: 'abs',
      left: x + 44,
      top: BALAO - 118,
      width: 118,
      height: 118,
      borderRadius: '50%',
      background: COR.turquesa,
      color: COR.tinta,
      display: 'grid',
      placeItems: 'center',
      font: "600 62px 'Plus Jakarta Sans'",
      html: String(i),
    });
  };
}

export const laminas = [
  ({ palco }) => {
    titulo(palco, '“Tem interesse?”', { fontSize: 114 });
    titulo(palco, 'Todo mundo diz que tem.', { top: 250, fontSize: 84, width: 700 });

    desenho(
      palco,
      `<path d="M560 720 C 560 560, 680 480, 800 490 C 940 500, 1010 600, 985 720 C 962 830, 800 850, 790 1010" stroke="${COR.tinta}" stroke-width="124"/>
       <circle cx="790" cy="1190" r="82" fill="${COR.turquesa}"/>`,
    );

    corpo(palco, 'Cinco perguntas que separam curiosidade de compra.', {
      top: 1030,
      width: 480,
      fontSize: 48,
    });
  },
  pergunta(
    1,
    'Como vocês resolvem isso hoje?',
    'Contra o que você concorre. Quase sempre é o jeito atual, e não outro fornecedor.',
  ),
  pergunta(
    2,
    'Por que|agora?',
    'Se existe uma data. “O contrato vence em março” é motivo. “Estamos dando uma olhada” ainda não é.',
    184,
  ),
  pergunta(
    3,
    'Quem mais vai usar?',
    'Quem pode dizer não depois. Na agência, quem atende a conta. Na distribuidora, o estoque.',
    164,
  ),
  pergunta(
    4,
    'E se ficar tudo como está?',
    'O tamanho do problema. Se a resposta for “nada”, talvez não seja hora de mandar proposta.',
    140,
  ),
  pergunta(
    5,
    'Como foi a última compra parecida?',
    'O caminho até o sim: três cotações, aval do sócio, cadastro de fornecedor.',
  ),
  ({ palco, pecas }) => {
    palco.style.background = COR.tinta;
    titulo(palco, 'Não faça as cinco na mesma ligação.', { fontSize: 120, color: '#fff' });
    desenho(palco, `<circle cx="790" cy="1190" r="82" fill="${COR.turquesa}"/>`);

    corpo(palco, 'Duas perguntas bem ouvidas rendem mais que um questionário.', {
      top: 540,
      width: 800,
      fontSize: 48,
      color: COR.claro,
    });

    corpo(palco, 'Qual é a sua primeira? Escreva nos comentários.', {
      top: 880,
      width: 760,
      fontSize: 60,
      fontWeight: 600,
      lineHeight: 1.22,
      color: '#fff',
    });

    pecas.criar(palco, {
      classe: 'abs',
      left: 84,
      top: 1180,
      html: pecas.logotipo({ altura: 88, escuro: true, ponto: COR.turquesa }),
    });
  },
];
