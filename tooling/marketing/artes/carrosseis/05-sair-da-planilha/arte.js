/**
 * @file Carrossel "Não apague a planilha. Ainda.": uma planilha só, da coluna A à AB, atravessa as
 * sete lâminas. As abas de baixo são os dias, e as células viram cartões no caminho.
 */
import { criar } from '../../../palco/pecas.js';
import { bloco, COR, corpo, desenho, titulo } from '../texto.js';

const TOPO = 72;
const LINHA = 117;
const COLUNA = 270;
const ABAS = 1242;
const DIAS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex'];
const linha = (n) => TOPO + n * LINHA;

function letra(n) {
  return n < 26 ? String.fromCharCode(65 + n) : `A${String.fromCharCode(39 + n)}`;
}

/** Grade, letras das colunas e abas. `dia`: índice da aba ativa. */
function planilha(palco, i, dia) {
  palco.style.background = COR.branco;

  const grade =
    [1, 2, 3, 4, 5, 6, 7, 8, 9]
      .map((n) => `<path d="M0 ${linha(n)} H1080" stroke="#d3dbe8" stroke-width="2.5"/>`)
      .join('') +
    [0, 1, 2, 3, 4]
      .map((n) => `<path d="M${n * COLUNA} ${TOPO} V${ABAS}" stroke="#d3dbe8" stroke-width="2.5"/>`)
      .join('');
  const cabeca = [0, 1, 2, 3]
    .map(
      (n) =>
        `<text x="${n * COLUNA + 135}" y="49" text-anchor="middle" font-family="Inter" font-weight="600" font-size="36" fill="${COR.claro}">${letra(i * 4 + n)}</text>`,
    )
    .join('');

  desenho(palco, `${grade}<rect width="1080" height="${TOPO}" fill="${COR.tinta}"/>${cabeca}`);
  bloco(palco, 0, ABAS, 1080, 108, COR.tinta);

  DIAS.forEach((nome, n) =>
    criar(palco, {
      classe: 'abs',
      html: nome,
      left: 24 + n * 208,
      top: ABAS,
      width: 200,
      height: 84,
      display: 'grid',
      placeItems: 'center',
      borderRadius: '0 0 20px 20px',
      background: n === dia ? COR.folha : 'transparent',
      color: n === dia ? COR.tinta : n < dia || dia === undefined ? COR.claro : '#8492ad',
      font: "600 42px 'Inter'",
    }),
  );
}

/** Título em células mescladas, com o contorno de seleção. */
function selecao(palco, texto, linhas = 3, estilo = {}) {
  bloco(palco, 0, TOPO, 1080, linhas * LINHA, COR.branco);

  bloco(palco, 32, TOPO + 24, 1016, linhas * LINHA - 24, COR.branco, {
    border: `8px solid ${COR.folha}`,
  });

  bloco(palco, 1032, linha(linhas) - 16, 32, 32, COR.folha, { border: '5px solid #fff' });
  titulo(palco, texto, { top: TOPO + 62, fontSize: 116, ...estilo });
}

function texto(palco, html, daLinha, linhas = 2, estilo = {}) {
  bloco(palco, 0, linha(daLinha) + 2, 1080, linhas * LINHA - 3, COR.branco);
  corpo(palco, html, { top: linha(daLinha) + 38, width: 900, fontSize: 50, ...estilo });
}

function celula(palco, html, coluna, daLinha, colunas = 1, estilo = {}) {
  criar(palco, {
    classe: 'abs',
    html,
    left: coluna * COLUNA + 2,
    top: linha(daLinha) + 2,
    width: colunas * COLUNA - 3,
    height: LINHA - 3,
    display: 'flex',
    alignItems: 'center',
    paddingLeft: 22,
    background: COR.branco,
    whiteSpace: 'nowrap',
    font: "500 40px 'Inter'",
    letterSpacing: '-0.02em',
    color: COR.ardosia,
    ...estilo,
  });
}

function cartao(palco, html, left, top, width = 480, destaque = false) {
  criar(palco, {
    classe: 'abs',
    html,
    left,
    top,
    width,
    padding: '24px 30px',
    borderRadius: 20,
    background: COR.branco,
    borderLeft: destaque ? `14px solid ${COR.folha}` : '14px solid #c9d3e4',
    boxShadow: '0 18px 40px -18px rgb(15 27 51 / 45%)',
    font: "600 42px/1.3 'Inter'",
    letterSpacing: '-0.02em',
    color: COR.tinta,
  });
}

export const laminas = [
  ({ palco }) => {
    planilha(palco, 0);
    selecao(palco, 'Não apague|a planilha.|Ainda.', 4, { fontSize: 122, top: TOPO + 50 });
    texto(palco, 'Cinco dias para levar o que importa para um funil, sem parar de vender.', 4);

    [
      ['cliente novo (2)', 0, 6, 2],
      ['preço antigo?', 2, 6, 2],
      ['ligar', 0, 7, 1, { background: '#d9f0de' }],
      ['ver c/ sócio', 1, 7, 1],
      ['não apagar!!', 2, 7, 1],
      ['ok', 3, 7, 1],
      ['Obs. antiga', 0, 8, 1],
      ['11 9 (incompleto)', 1, 8, 2, { background: '#d9f0de' }],
      ['#REF!', 3, 8, 1],
      ['cliente novo (3)', 0, 9, 2],
      ['????', 2, 9, 1],
    ].forEach((c) => celula(palco, ...c));
  },
  ({ palco }) => {
    planilha(palco, 1, 0);
    selecao(palco, 'Faça uma cópia e guarde.');
    texto(palco, 'Ponha a data no nome. A dúvida que surgir na sexta se resolve nela.', 3);
    celula(palco, 'clientes', 0, 6, 2);
    celula(palco, 'em uso', 2, 6, 2);
    celula(palco, 'clientes_copia_segunda', 0, 7, 2, { background: '#d9f0de', color: COR.tinta });
    celula(palco, 'ninguém mexe', 2, 7, 2, { background: '#d9f0de', color: COR.tinta });
  },
  ({ palco }) => {
    planilha(palco, 2, 1);
    selecao(palco, 'Corte as colunas que ninguém lê.');
    texto(palco, 'Ninguém usou no último mês? Fica só na cópia.', 3, 1.6);

    const colunas = [
      ['Nome', 1],
      ['Fax', 0],
      ['Empresa', 1],
      ['Obs. 2', 0],
      ['Telefone', 1],
      ['Status antigo', 0],
      ['Etapa', 1],
      ['Obs. antiga', 0],
      ['Responsável', 1],
      ['Cor', 0],
    ];

    colunas.forEach(([nome, fica], n) =>
      celula(palco, fica ? nome : `<s>${nome}</s>`, (n % 2) * 2, 5 + Math.floor(n / 2), 2, {
        paddingLeft: n % 2 ? 40 : 84,
        fontSize: '46px',
        fontWeight: 600,
        background: fica ? '#d9f0de' : COR.branco,
        color: fica ? COR.tinta : '#8793a8',
      }),
    );
  },
  ({ palco, pecas }) => {
    planilha(palco, 3, 2);
    selecao(palco, 'Comece por|quem está ativo.');
    texto(palco, 'O resto da lista pode esperar.', 3, 1.2);

    pecas.foto(palco, 'e8-importar', {
      largura: 912,
      altura: 656,
      left: 84,
      top: 556,
      recorte: { x: 34, y: 990, w: 1337 },
    });
  },
  ({ palco }) => {
    planilha(palco, 4, 3);
    selecao(palco, 'Negócio novo só entra no funil.');

    texto(
      palco,
      'A planilha vira consulta. Preencher nos dois lugares cansa, e um deles sempre atrasa.',
      3,
      2.2,
    );

    bloco(palco, COLUNA, linha(6), 1080 - COLUNA, ABAS - linha(6), COR.tinta);
    celula(palco, 'só leitura', 0, 6, 1, { opacity: 0.55 });
    celula(palco, 'só leitura', 0, 7, 1, { opacity: 0.4 });
    celula(palco, 'só leitura', 0, 8, 1, { opacity: 0.25 });

    cartao(
      palco,
      'Contrato de manutenção<br><span style="font-weight:500;color:#3b4a63">Visita marcada</span>',
      330,
      linha(6) + 48,
      580,
      true,
    );

    cartao(
      palco,
      'Site da filial<br><span style="font-weight:500;color:#3b4a63">Proposta enviada</span>',
      416,
      linha(6) + 258,
      580,
    );
  },
  ({ palco, pecas }) => {
    planilha(palco, 5, 4);
    selecao(palco, 'Faça a reunião olhando o funil.');
    texto(palco, 'O que faltar entra ali, na hora.', 3, 1.2);
    bloco(palco, 0, linha(4) + 60, 1080, ABAS - linha(4) - 60, COR.tinta);

    pecas.foto(palco, 'e8-quadro-reuniao', {
      largura: 996,
      altura: 556,
      left: 84,
      top: 640,
      recorte: { x: 828, y: 420, w: 1560 },
    });
  },
  ({ palco, pecas }) => {
    planilha(palco, 6);
    selecao(palco, 'E a planilha?|Segue boa para:');

    ['Simular margem', 'Fazer uma conta rápida', 'Montar a lista de um evento'].forEach((item, n) =>
      celula(palco, item, 0, 3 + n, 4, {
        paddingLeft: 84,
        fontSize: '56px',
        fontWeight: 600,
        color: COR.tinta,
      }),
    );

    texto(palco, 'Mande para a pessoa que atualiza a planilha sozinha.', 6.3, 2, {
      width: 860,
      fontSize: 54,
    });

    bloco(palco, 0, linha(8.3), 1080, ABAS - linha(8.3), COR.branco);

    pecas.criar(palco, {
      classe: 'abs',
      left: 84,
      top: 1090,
      html: pecas.logotipo({ altura: 88, ponto: COR.folha }),
    });
  },
];
