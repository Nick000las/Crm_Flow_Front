/**
 * @file Carrossel "Leia esta anotação daqui a uma semana": a mesma folha de caderno fica parada
 * enquanto o marcador anda, frase por frase, e no fim ela é reescrita.
 */
import { bloco, COR, corpo, desenho, titulo } from '../texto.js';

const LINHAS = ['Falei com a Renata.', 'Gostou.', 'Vai ver', 'e me fala.'];
const PAUTA = 128;
const CORTE = 640;

/** A folha: a pauta passa de uma lâmina para a outra. `ativa` recebe o marcador. */
function folha(palco, ativa) {
  palco.style.background = COR.branco;

  desenho(
    palco,
    [1, 2, 3, 4]
      .map((n) => `<path d="M0 ${n * PAUTA + 50} H1080" stroke="#cfd8e8" stroke-width="3"/>`)
      .join(''),
  );

  LINHAS.forEach((linha, i) => {
    const el = titulo(palco, linha, {
      top: 62 + i * PAUTA,
      left: ativa === i ? 64 : 84,
      width: 'max-content',
      fontSize: 92,
      lineHeight: 1.12,
      padding: ativa === i ? '0 20px 6px' : '0',
      borderRadius: 14,
      background: ativa === i ? COR.violeta : 'none',
      color: ativa === i ? '#fff' : ativa === undefined ? COR.tinta : '#8793a8',
    });

    if (ativa !== undefined && i < ativa) {
      bloco(palco, 76, 62 + i * PAUTA + 56, el.offsetWidth + 16, 7, COR.violeta, {
        borderRadius: 4,
      });
    }
  });
}

function pergunta(indice, texto, resposta) {
  return ({ palco }) => {
    folha(palco, indice);
    bloco(palco, 0, CORTE, 1080, 1350 - CORTE, COR.tinta);
    titulo(palco, texto, { top: CORTE + 76, fontSize: 96, color: '#fff' });

    corpo(palco, resposta, {
      bottom: 104,
      width: 900,
      paddingLeft: 36,
      borderLeft: `8px solid ${COR.violeta}`,
      fontSize: 50,
      color: '#fff',
    });
  };
}

export const laminas = [
  ({ palco }) => {
    folha(palco);
    bloco(palco, 0, CORTE, 1080, 1350 - CORTE, COR.tinta);

    titulo(palco, 'Leia esta anotação daqui a uma semana.', {
      top: CORTE + 84,
      fontSize: 116,
      color: '#fff',
    });

    corpo(palco, 'Depois de cada conversa, quatro coisas precisam ficar escritas.', {
      top: 1150,
      width: 860,
      color: COR.claro,
    });
  },
  pergunta(
    0,
    'E quem é a Renata?',
    'Renata, de compras. Quem aprova a troca é o Otávio, gerente da produção.',
  ),
  pergunta(
    1,
    'Gostou de quê?',
    'Da fita em caixa menor. Hoje eles compram a caixa grande e sobra no estoque.',
  ),
  pergunta(
    2,
    'Ver o quê, com quem?',
    'Vai testar duas caixas na linha de embalagem, com o Otávio, até quarta.',
  ),
  pergunta(3, 'Quem liga para quem?', 'Eu ligo. Quinta, às 10h, para saber como foi o teste.'),
  ({ palco }) => {
    palco.style.background = COR.branco;
    titulo(palco, 'A mesma conversa, agora com memória.', { top: 72 });

    const partes = [
      ['Quem decide', 'Otávio, da produção'],
      ['O que precisa', 'Fita em caixa menor'],
      ['O que ficou combinado', 'Teste de duas caixas até quarta'],
      ['Próximo contato', 'Eu ligo na quinta, às 10h'],
    ];

    partes.forEach(([rotulo, texto], i) => {
      const y = 356 + i * 240;

      desenho(palco, `<path d="M0 ${y + 206} H1080" stroke="#cfd8e8" stroke-width="3"/>`);

      corpo(palco, rotulo, {
        top: y + 24,
        width: 'max-content',
        padding: '4px 18px 6px',
        borderRadius: 12,
        fontSize: 40,
        background: COR.violeta,
        color: '#fff',
      });

      corpo(palco, texto, { top: y + 108, fontSize: 58, fontWeight: 600, color: COR.tinta });
    });
  },
  ({ palco, pecas }) => {
    palco.style.background = COR.branco;
    bloco(palco, 0, CORTE, 1080, 1350 - CORTE, COR.nevoa);

    desenho(
      palco,
      [1, 2, 3, 4]
        .map((n) => `<path d="M0 ${n * PAUTA + 50} H1080" stroke="#cfd8e8" stroke-width="3"/>`)
        .join(''),
    );

    titulo(palco, 'Abra uma|anotação|de ontem.', { top: 62, fontSize: 116, lineHeight: 1.104 });

    corpo(palco, 'Ela responde às quatro perguntas?', {
      top: 474,
      fontSize: 52,
      fontWeight: 600,
      lineHeight: 1.2,
    });

    corpo(palco, 'Salve esta lista e deixe à mão na próxima ligação.', {
      top: 730,
      width: 860,
      fontSize: 60,
      fontWeight: 600,
      lineHeight: 1.24,
      color: COR.tinta,
    });

    pecas.criar(palco, {
      classe: 'abs',
      left: 84,
      top: 1178,
      html: pecas.logotipo({ altura: 88, ponto: COR.violeta }),
    });
  },
];
