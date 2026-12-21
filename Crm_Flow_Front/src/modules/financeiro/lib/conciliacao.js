/**
 * @file Conciliação do extrato (M7.2): situações das linhas, a query da lista, o layout do CSV, o
 * resumo da importação e o corpo de "conciliar". Puro. `valorCentavos` da linha tem sinal: positivo
 * é entrada (lançamento a receber), negativo é saída (a pagar).
 */
import { FORMAS, TAMANHO_LISTA } from './financeiro.js';

/** @type {Readonly<Record<string, { rotulo: string, variante: string }>>} */
export const SITUACOES = Object.freeze({
  pendente: { rotulo: 'Pendentes', variante: 'warning' },
  conciliada: { rotulo: 'Conciliadas', variante: 'success' },
  ignorada: { rotulo: 'Ignoradas', variante: 'outline' },
});

export const EXTENSOES_DO_EXTRATO = '.ofx,.csv,.txt';

/** Ajuda da tela de importação (o back reconhece OFX e CSV pelo conteúdo). */
export const LAYOUT_CSV = Object.freeze([
  'OFX: o arquivo que o banco exporta, sem ajuste.',
  'CSV: o cabeçalho fica na primeira linha, com uma coluna de data, uma de descrição (ou histórico, memo, description) e uma de valor (ou amount), em qualquer ordem.',
  'Separador: ponto e vírgula, vírgula ou tabulação. Datas: dd/mm/aaaa ou aaaa-mm-dd.',
  'Valores como 1.234,56, -89,90 ou 1500.50. Valor negativo é saída.',
  'Até 5.000 movimentos por arquivo. Reenviar o mesmo arquivo, ou um período que se sobrepõe, não duplica.',
]);

/** @param {string} situacao */
export function situacaoValida(situacao) {
  return Object.hasOwn(SITUACOES, situacao ?? '') ? situacao : 'pendente';
}

/** @param {{ contaId?: string, situacao?: string, page?: number }} filtros */
export function queryDasLinhas({ contaId, situacao, page } = {}) {
  const params = new URLSearchParams();

  if (contaId) {
    params.set('contaId', contaId);
  }

  params.set('situacao', situacaoValida(situacao));
  params.set('page', String(Math.max(1, Number(page) || 1)));
  params.set('perPage', String(TAMANHO_LISTA));

  return params.toString();
}

/** "12 novas, 3 já importadas, 1 descartada (valor zero)". */
export function resumoDaImportacao(resposta) {
  const importadas = Number(resposta?.importadas) || 0;
  const jaImportadas = Number(resposta?.jaImportadas) || 0;
  const descartadas = Number(resposta?.descartadas) || 0;
  const partes = [
    `${importadas} ${importadas === 1 ? 'nova' : 'novas'}`,
    `${jaImportadas} ${jaImportadas === 1 ? 'já importada' : 'já importadas'}`,
  ];

  if (descartadas > 0) {
    partes.push(`${descartadas} ${descartadas === 1 ? 'descartada' : 'descartadas'} (valor zero)`);
  }

  return partes.join(', ');
}

/** Entrada concilia com "a receber"; saída, com "a pagar". @param {{ valorCentavos: number }} linha */
export function naturezaDaLinha(linha) {
  return Number(linha?.valorCentavos) < 0 ? 'pagar' : 'receber';
}

export function valorAbsoluto(linha) {
  return Math.abs(Number(linha?.valorCentavos) || 0);
}

/**
 * Corpo de `POST /extratos/linhas/:id/conciliar`: **um** destes, `lancamentoId` (com a `forma`) ou
 * `baixaId`.
 *
 * @param {{ lancamentoId?: string | null, baixaId?: string | null, forma?: string }} valores
 * @returns {{ corpo: object } | { erro: string }}
 */
export function corpoDaConciliacao({ lancamentoId, baixaId, forma } = {}) {
  if (Boolean(lancamentoId) === Boolean(baixaId)) {
    return { erro: 'Escolha um lançamento ou uma baixa.' };
  }

  if (baixaId) {
    return { corpo: { baixaId } };
  }

  if (!Object.hasOwn(FORMAS, forma ?? '')) {
    return { erro: 'Escolha a forma de pagamento.' };
  }

  return { corpo: { lancamentoId, forma } };
}

/** O 409 que pede para recarregar a lista (a linha mudou enquanto era conciliada). */
export function linhaMudou(apiError) {
  return (
    apiError?.status === 404 ||
    (apiError?.status === 409 && /mudou/i.test(String(apiError?.message ?? '')))
  );
}
