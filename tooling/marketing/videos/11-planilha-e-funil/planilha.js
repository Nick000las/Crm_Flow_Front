/**
 * @file Planilha desenhada do Reel 11, em tela cheia: neutra, sem lembrar programa nenhum. Tudo é
 * dado fictício e as contas fecham de verdade.
 */
const TOPO = 640;
const LINHA = 104;
const COLUNAS = [
  { x: 0, w: 84 },
  { x: 84, w: 470 },
  { x: 554, w: 190 },
  { x: 744, w: 336 },
];

export const ITENS = [
  ['Cadeira', 12, 640],
  ['Mesa', 6, 890],
  ['Armário', 4, 1150],
  ['Luminária', 10, 95],
];

export const moeda = (valor) =>
  new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 }).format(valor);

export const SOMA = ITENS.reduce((total, [, qtd, preco]) => total + qtd * preco, 0);

export function planilha(pecas, pai) {
  const { criar } = pecas;
  const fundo = criar(pai, { classe: 'camada' });

  fundo.style.background = [
    'linear-gradient(90deg, #eef1f7 0 84px, transparent 84px)',
    ...COLUNAS.slice(1).map(
      ({ x }) =>
        `linear-gradient(90deg, transparent ${x - 1}px, #d7deea ${x - 1}px ${x + 1}px, transparent ${x + 1}px)`,
    ),
    `repeating-linear-gradient(#ffffff 0 ${LINHA - 2}px, #d7deea ${LINHA - 2}px ${LINHA}px)`,
  ].join(', ');

  fundo.style.backgroundPosition = `0 0, 0 0, 0 0, 0 0, 0 ${TOPO % LINHA}px`;

  // O alto fica liso, para a frase; a grade começa no cabeçalho.
  criar(fundo, { classe: 'abs', left: 0, top: 0, width: 1080, height: TOPO, background: '#fff' });

  /** Célula por coluna (0 a 3) e linha contada do cabeçalho. */
  function celula(coluna, linha, texto, estilo = {}) {
    const { x, w } = COLUNAS[coluna];

    return criar(fundo, {
      ...{ classe: 'abs', html: texto, left: x, top: TOPO + linha * LINHA, width: w },
      ...{ height: LINHA, padding: '0 26px', display: 'flex', alignItems: 'center' },
      ...{ justifyContent: coluna > 1 ? 'flex-end' : 'flex-start', whiteSpace: 'nowrap' },
      ...{ font: "500 46px 'Inter'", fontVariantNumeric: 'tabular-nums', color: '#0f1b33' },
      ...estilo,
    });
  }

  ['', 'A', 'B', 'C'].forEach((letra, i) =>
    celula(i, 0, letra, {
      ...{ justifyContent: 'center', background: '#eef1f7', color: '#3b4a63' },
      ...{ fontSize: '36px', borderBottom: '2px solid #d7deea' },
    }),
  );

  for (let linha = 1; linha < 13; linha += 1) {
    celula(0, linha, String(linha), {
      ...{ justifyContent: 'center', padding: 0, color: '#3b4a63', fontSize: '36px' },
    });
  }

  ['Item', 'Qtd.', 'Total'].forEach((nome, i) => celula(i + 1, 1, nome, { fontWeight: 700 }));

  const totais = ITENS.map(([nome, qtd, preco], i) => {
    celula(1, i + 2, nome);
    celula(2, i + 2, String(qtd));

    return celula(3, i + 2, moeda(qtd * preco));
  });

  celula(1, 6, 'Soma', { fontWeight: 700 });

  const soma = celula(3, 6, '', { fontWeight: 700 });
  const caixa = (coluna, linha, linhas = 1, cor = '#7a5af8') =>
    criar(fundo, {
      ...{ classe: 'abs', left: COLUNAS[coluna].x - 3, top: TOPO + linha * LINHA - 3 },
      ...{ width: COLUNAS[coluna].w + 4, height: LINHA * linhas + 4, zIndex: 3 },
      ...{ border: `7px solid ${cor}`, borderRadius: 6 },
    });

  return { fundo, celula, caixa, soma, totais, TOPO, LINHA };
}
