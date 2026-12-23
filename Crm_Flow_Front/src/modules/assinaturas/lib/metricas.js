/**
 * @file As métricas das assinaturas (M9.7 e M9.8) em português: indicadores do mês com a diferença para o
 * anterior, movimento do MRR, vencimentos e faixas de atraso. As contas são do back; aqui só se
 * comparam dois meses e se somam as partes. `null` é "não dá para calcular" e aparece como "—". Puro.
 */
import { textoDeCentavos } from '../../../lib/dinheiro.js';
import { rotuloCurtoDoMes, rotuloDoMes } from '../../crm/lib/forecast-textos.js';
import { formatarDia } from '../../financeiro/lib/financeiro.js';
import { contar } from './ciclo.js';

/** O máximo da API, com o mês atual. */
export const MESES_DAS_METRICAS = 12;

const DECIMAL = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });
const ehNumero = (valor) => typeof valor === 'number' && Number.isFinite(valor);
const duasCasas = (valor) => Math.round(valor * 100) / 100;

/** 72.73 → "72,73%"; `null` → "—". @param {unknown} valor já de 0 a 100 (o NRR pode passar) */
export const textoDoPercentual = (valor) => (ehNumero(valor) ? `${DECIMAL.format(valor)}%` : '—');

const DINHEIRO = { texto: textoDeCentavos, diferenca: textoDeCentavos };
const INTEIRO = {
  texto: (valor) => (ehNumero(valor) ? DECIMAL.format(valor) : '—'),
  diferenca: (valor) => DECIMAL.format(valor),
};
const PERCENTUAL = {
  texto: textoDoPercentual,
  diferenca: (valor) => `${DECIMAL.format(valor)} p.p.`,
};

/** `subirEhBom`: só o churn melhora quando cai. */
const INDICADORES = Object.freeze([
  {
    chave: 'mrr',
    rotulo: 'MRR',
    ajuda: 'Receita recorrente por mês. O plano anual entra dividido por 12.',
    ler: (mes) => mes.mrrCentavos,
    formato: DINHEIRO,
    subirEhBom: true,
  },
  {
    chave: 'arr',
    rotulo: 'ARR',
    ajuda: 'A mesma receita, por ano.',
    ler: (mes) => mes.arrCentavos,
    formato: DINHEIRO,
    subirEhBom: true,
  },
  {
    chave: 'clientes',
    rotulo: 'Clientes',
    ajuda: 'Os que contam no MRR.',
    ler: (mes) => mes.clientes,
    formato: INTEIRO,
    subirEhBom: true,
  },
  {
    chave: 'arpa',
    rotulo: 'ARPA',
    ajuda: 'Receita média por cliente: MRR dividido pelos clientes.',
    ler: (mes) => mes.arpaCentavos,
    formato: DINHEIRO,
    subirEhBom: true,
  },
  {
    chave: 'churn',
    rotulo: 'Churn de clientes',
    ajuda: 'Dos clientes do começo do mês, quantos cancelaram.',
    ler: (mes) => mes.churnDeClientes.percentual,
    detalhe: ({ churnDeClientes: { cancelados, base }, churnDeReceitaPercentual }) =>
      base > 0
        ? `${cancelados} de ${contar(base, 'cliente', 'clientes')}. Churn de receita: ${textoDoPercentual(churnDeReceitaPercentual)}`
        : 'Nenhum cliente no começo do mês.',
    formato: PERCENTUAL,
    subirEhBom: false,
  },
  {
    chave: 'nrr',
    rotulo: 'NRR',
    ajuda:
      'Quanto da receita do começo do mês ficou, sem contar clientes novos nem os que voltaram.',
    ler: (mes) => mes.nrrPercentual,
    formato: PERCENTUAL,
    subirEhBom: true,
  },
  {
    chave: 'ltv',
    rotulo: 'LTV',
    ajuda:
      'Quanto um cliente rende até sair: ARPA dividido pelo churn médio dos 3 últimos meses fechados. Sem cancelamento, fica vazio.',
    ler: (mes) => mes.ltvCentavos,
    formato: DINHEIRO,
    subirEhBom: true,
  },
]);

/** @returns {{ texto: string, sentido: 'subiu' | 'desceu' | 'igual', bom: boolean | null } | null} */
function diferencaDe({ ler, formato, subirEhBom }, atual, anterior) {
  const depois = ler(atual);
  const antes = anterior ? ler(anterior) : null;

  if (!ehNumero(depois) || !ehNumero(antes)) {
    return null;
  }

  const valor = duasCasas(depois - antes);

  if (valor === 0) {
    return { texto: 'Sem mudança', sentido: 'igual', bom: null };
  }

  const subiu = valor > 0;

  return {
    texto: `${subiu ? '+' : '−'}${formato.diferenca(Math.abs(valor))}`,
    sentido: subiu ? 'subiu' : 'desceu',
    bom: subiu === subirEhBom,
  };
}

/** @param {any[]} meses da API, do mais antigo ao atual */
export function indicadoresDoMes(meses) {
  const atual = meses[meses.length - 1];
  const anterior = meses[meses.length - 2];

  return INDICADORES.map((indicador) => ({
    chave: indicador.chave,
    rotulo: indicador.rotulo,
    ajuda: indicador.ajuda,
    valor: indicador.formato.texto(indicador.ler(atual)),
    detalhe: indicador.detalhe?.(atual) ?? null,
    diferenca: diferencaDe(indicador, atual, anterior),
  }));
}

/** @param {{ fechado: boolean, parcial: boolean }} mes */
export const selosDoMes = ({ fechado, parcial }) =>
  [
    !fechado && { rotulo: 'Em andamento', variante: 'info' },
    parcial && { rotulo: 'Incompleto', variante: 'warning' },
  ].filter(Boolean);

/** Com o que o mês atual é comparado, e o que ainda pode mudar. @param {any[]} meses */
export function textoDaComparacao(meses) {
  const atual = meses[meses.length - 1];
  const anterior = meses[meses.length - 2];

  return [
    anterior &&
      `Comparado com ${rotuloDoMes(anterior.mes)}${anterior.parcial ? ', que está incompleto' : ''}.`,
    !atual.fechado && 'O mês ainda não acabou: os números podem mudar.',
  ]
    .filter(Boolean)
    .join(' ');
}

/** Com um mês só não há o que comparar. @param {{ meses: any[], historicoDesde: string | null }} metricas */
export function textoDoHistorico({ meses, historicoDesde }) {
  if (meses.length > 1) {
    return null;
  }

  return historicoDesde
    ? `O histórico começa em ${formatarDia(historicoDesde)}. A comparação aparece a partir do segundo mês.`
    : 'O histórico começa com a primeira assinatura.';
}

/** @param {number} quantas @returns {string | null} */
export function textoDasEmpresasSemAssinatura(quantas) {
  if (!quantas) {
    return null;
  }

  return quantas === 1
    ? '1 empresa em uso não tem assinatura e não entra nestes números.'
    : `${quantas.toLocaleString('pt-BR')} empresas em uso não têm assinatura e não entram nestes números.`;
}

const clientesEValor = ({ clientes, mrrCentavos }) =>
  `${contar(clientes, 'cliente', 'clientes')}, ${textoDeCentavos(mrrCentavos)}`;

/** O que cerca o MRR: a parte em atraso está dentro; o resto, fora. @param {any} mes */
export const situacoesDoMes = (mes) => [
  ['Inadimplentes (dentro do MRR)', clientesEValor(mes.inadimplentes)],
  ['Pausadas (fora do MRR)', clientesEValor(mes.pausadas)],
  ['Suspensas (fora do MRR)', clientesEValor(mes.suspensas)],
  ['Em teste (fora do MRR)', String(mes.emTrial)],
  ['Gratuitas (fora do MRR)', String(mes.gratuitas)],
];

/** Na ordem da conta: o que entra e depois o que sai. A API manda tudo positivo. */
export const MOVIMENTOS = Object.freeze([
  { chave: 'novos', rotulo: 'Novos', entra: true },
  { chave: 'migrados', rotulo: 'Migrados', entra: true },
  { chave: 'reativacoes', rotulo: 'Reativações', entra: true },
  { chave: 'retomadas', rotulo: 'Retomadas', entra: true },
  { chave: 'expansao', rotulo: 'Expansão', entra: true },
  { chave: 'contracao', rotulo: 'Contração', entra: false },
  { chave: 'paradas', rotulo: 'Pausas e suspensões', entra: false },
  { chave: 'cancelamentos', rotulo: 'Cancelamentos', entra: false },
]);

const comSinal = (centavos, entra) =>
  centavos === 0 ? textoDeCentavos(0) : `${entra ? '+' : '−'}${textoDeCentavos(centavos)}`;

/** Uma linha da tabela, na ordem de `MOVIMENTOS`. @param {any} movimento */
export const linhaDoMovimento = (movimento) =>
  MOVIMENTOS.map(({ chave, entra }) => {
    const { clientes, mrrCentavos } = movimento[chave];

    return {
      chave,
      texto: comSinal(mrrCentavos, entra),
      clientes: clientes > 0 ? contar(clientes, 'cliente', 'clientes') : null,
    };
  });

/** Sem os migrados, que já pagavam por fora: não são crescimento. */
const totalDe = (movimento, queEntra) =>
  comSinal(
    MOVIMENTOS.filter(({ chave, entra }) => entra === queEntra && chave !== 'migrados').reduce(
      (soma, { chave }) => soma + movimento[chave].mrrCentavos,
      0,
    ),
    queEntra,
  );

export const SERIES_DO_MRR = Object.freeze([
  { chave: 'mrr', rotulo: 'MRR', cor: 'var(--primary)', ler: (mes) => mes.mrrCentavos },
]);

/** Do que venceu no mês. "Depois do aviso" é só a ordem dos fatos, não a causa. */
export const SERIES_DOS_VENCIMENTOS = Object.freeze([
  {
    chave: 'emDia',
    rotulo: 'Pago em dia',
    cor: 'var(--info)',
    ler: ({ vencimentos }) => vencimentos.emDiaCentavos,
  },
  {
    chave: 'comAviso',
    rotulo: 'Pago depois do aviso',
    cor: 'var(--brand-teal)',
    ler: ({ vencimentos }) => vencimentos.recuperadoComAvisoCentavos,
  },
  {
    chave: 'semAviso',
    rotulo: 'Pago com atraso, sem aviso',
    cor: 'var(--chart-4)',
    ler: ({ vencimentos }) => vencimentos.recuperadoSemAvisoCentavos,
  },
  {
    chave: 'emAberto',
    rotulo: 'Em aberto',
    cor: 'var(--destructive)',
    ler: ({ vencimentos }) => vencimentos.emAbertoCentavos,
  },
]);

/**
 * Os meses para o gráfico, em reais. `null` quando ele não diria nada: um mês só ou tudo zerado.
 *
 * @param {any[]} meses
 * @param {readonly { chave: string, ler: (mes: any) => number }[]} series
 */
export function pontosDoGrafico(meses, series) {
  const pontos = meses.map((mes) => ({
    mes,
    // O asterisco é explicado na legenda.
    rotulo: `${rotuloCurtoDoMes(mes.mes)}${mes.parcial ? '*' : ''}`,
    ...Object.fromEntries(series.map(({ chave, ler }) => [chave, ler(mes) / 100])),
  }));
  const temValor = pontos.some((ponto) => series.some(({ chave }) => ponto[chave] > 0));

  return pontos.length > 1 && temValor ? pontos : null;
}

/** @param {any} mes */
export const dicaDoMrr = ({ mrrCentavos, clientes, movimento }) => [
  ['MRR', textoDeCentavos(mrrCentavos)],
  ['Clientes', String(clientes)],
  ['Entrou', totalDe(movimento, true)],
  ...(movimento.migrados.mrrCentavos > 0
    ? [['Migrados', comSinal(movimento.migrados.mrrCentavos, true)]]
    : []),
  ['Saiu', totalDe(movimento, false)],
];

/** @param {any} mes */
export const dicaDosVencimentos = (mes) => [
  ...SERIES_DOS_VENCIMENTOS.map(({ rotulo, ler }) => [rotulo, textoDeCentavos(ler(mes))]),
  ['Inadimplência', textoDoPercentual(mes.vencimentos.inadimplenciaPercentual)],
];

/** @param {{ de: number, ate: number | null }} faixa */
export const rotuloDaFaixa = ({ de, ate }) =>
  ate === null ? `Mais de ${de - 1} dias` : `${de} a ${ate} dias`;

/** @param {{ de: number, ate: number | null, cobrancas: number, valorCentavos: number }[]} atraso */
export function barrasDoAtraso(atraso) {
  return atraso.map((faixa) => ({
    chave: String(faixa.de),
    rotulo: rotuloDaFaixa(faixa),
    detalhe: contar(faixa.cobrancas, 'cobrança', 'cobranças'),
    valorCentavos: faixa.valorCentavos,
  }));
}

/** Com a parte de cada plano no MRR. @param {any} mes */
export function barrasPorPlano({ porPlano, mrrCentavos }) {
  return porPlano.map((plano) => ({
    chave: plano.planoId,
    rotulo: plano.nome,
    detalhe: `${contar(plano.clientes, 'cliente', 'clientes')}, ${textoDoPercentual(
      mrrCentavos > 0 ? duasCasas((plano.mrrCentavos / mrrCentavos) * 100) : null,
    )} do MRR`,
    valorCentavos: plano.mrrCentavos,
  }));
}
