/**
 * @file Carrossel "Perdeu por preço": a palavra PREÇO se abre e cada letra revela outro motivo. O
 * índice no alto mostra em que letra estamos.
 */
import { bloco, COR, corpo, titulo } from '../texto.js';

const FONTE = 'Plus Jakarta Sans';

function indice(palco, ativa, escuro) {
  [...'PREÇO'].forEach((letra, i) =>
    titulo(palco, letra, {
      left: 84 + i * 62,
      top: 76,
      width: 60,
      fontSize: 58,
      color: i === ativa ? COR.coral : escuro ? '#5c6b88' : '#a9b4c8',
    }),
  );
}

function letra(i, [inicial, resto, encaixe], texto, pergunta, detalhe) {
  return ({ palco, pecas }) => {
    const escuro = i === 2;

    palco.style.background = escuro ? COR.tinta : i % 2 ? COR.branco : COR.nevoa;
    indice(palco, i, escuro);

    pecas.criar(palco, {
      classe: 'abs',
      left: 52,
      top: 150,
      width: 1100,
      whiteSpace: 'nowrap',
      color: escuro ? '#fff' : COR.tinta,
      fontFamily: FONTE,
      fontWeight: 600,
      fontSize: 640,
      lineHeight: 1,
      letterSpacing: '-0.05em',
      html: `${inicial}<span style="font-size:144px;letter-spacing:-.035em;margin-left:${encaixe}px">${resto}</span>`,
    });

    corpo(palco, texto, {
      top: 830,
      fontSize: 56,
      fontWeight: 600,
      lineHeight: 1.24,
      color: escuro ? '#fff' : COR.tinta,
    });

    bloco(palco, 84, 1078, 1000, 5, COR.coral);

    corpo(palco, 'Pergunte a quem disse não:', {
      top: 1112,
      fontSize: 40,
      color: escuro ? COR.claro : COR.ardosia,
    });

    corpo(palco, `“${pergunta}”`, {
      top: 1172,
      fontSize: 48,
      fontWeight: 600,
      color: escuro ? '#fff' : COR.tinta,
    });

    detalhe?.({ palco, pecas });
  };
}

export const laminas = [
  ({ palco, pecas }) => {
    palco.style.background = COR.tinta;
    titulo(palco, 'O cliente disse que foi', { top: 330, fontSize: 84, color: '#fff' });

    pecas.criar(palco, {
      classe: 'abs txt',
      html: 'PREÇO',
      left: 70,
      top: 420,
      width: 960,
      color: COR.coral,
      fontFamily: FONTE,
      fontWeight: 600,
      fontSize: 284,
      lineHeight: 1.2,
      letterSpacing: '-0.055em',
    });

    corpo(palco, 'Cabem outros cinco motivos dentro dessa palavra.<br>Um por letra.', {
      top: 860,
      width: 860,
      fontSize: 48,
      color: COR.claro,
    });
  },
  letra(
    0,
    ['P', 'razo', -104],
    'O valor servia. A data, não: ele precisava na sexta e a entrega era em 12 dias.',
    'Para quando você precisava?',
  ),
  letra(
    1,
    ['R', 'esposta', 22],
    'O orçamento saiu na quinta. Ele tinha decidido na terça.',
    'Em que dia você decidiu?',
  ),
  letra(
    2,
    ['E', 'scopo', 40],
    'Ele comparou a sua instalação completa com um orçamento só de peças.',
    'O que estava incluído no outro?',
  ),
  letra(
    3,
    ['C', 'ontato', 14],
    'Quem adorou a proposta não era quem assinava o pedido.',
    'Quem mais participou da decisão?',
    ({ palco, pecas }) => {
      // A cedilha não coube na palavra: caiu e ficou no chão.
      pecas.criar(palco, {
        classe: 'abs',
        left: 880,
        top: 978,
        transform: 'rotate(90deg)',
        html: `<svg width="90" height="110" viewBox="0 0 90 110" fill="none"><path d="M46 6 L38 34 C 62 32, 76 46, 74 66 C 72 90, 42 100, 14 88" stroke="${COR.coral}" stroke-width="21" stroke-linejoin="round"/></svg>`,
      });
    },
  ),
  letra(
    4,
    ['O', 'casião', 20],
    'Ele quer trocar de fornecedor, mas o contrato atual só vence em março.',
    'Quando vale a pena eu voltar?',
  ),
  ({ palco, pecas }) => {
    palco.style.background = COR.tinta;
    titulo(palco, 'E preço, quando for preço mesmo.', { fontSize: 112, color: '#fff' });

    corpo(
      palco,
      'Prazo, resposta, escopo, contato, ocasião. Troque pelas palavras da sua empresa.',
      {
        top: 510,
        width: 860,
        fontSize: 48,
        color: COR.claro,
      },
    );

    bloco(palco, 84, 800, 1000, 5, COR.coral);

    corpo(palco, 'Releia as suas três últimas perdas. Qual letra aparece mais?', {
      top: 850,
      width: 900,
      fontSize: 56,
      fontWeight: 600,
      lineHeight: 1.24,
      color: '#fff',
    });

    pecas.criar(palco, {
      classe: 'abs',
      left: 84,
      top: 1180,
      html: pecas.logotipo({ altura: 88, escuro: true, ponto: COR.coral }),
    });
  },
];
