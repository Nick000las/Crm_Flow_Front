/**
 * @file Pagamento de uma cobrança da assinatura (M9.4), registrado à mão pelo DONO: sempre o total, sem
 * volta. Puro.
 */
import { hojeEmSaoPaulo } from '../../admin/lib/pagamentos.js';
import { dataValida } from '../../financeiro/lib/financeiro.js';
import { rotuloDaForma } from './catalogo.js';
import { SUSPENSA } from './ciclo.js';

export const OBSERVACAO_MAX = 1000;

/** @param {string[]} [formas] `formasDoPagamento` das opções, e não `formasPagamento`, que são as do plano */
export const opcoesDeForma = (formas = []) =>
  formas.map((valor) => ({ valor, rotulo: rotuloDaForma(valor) }));

/** @param {string} [hoje] */
export const valoresDoPagamento = (hoje = hojeEmSaoPaulo()) => ({
  pagoEm: hoje,
  forma: '',
  observacao: '',
});

/**
 * @param {ReturnType<typeof valoresDoPagamento>} valores
 * @param {string} hoje
 * @returns {{ corpo: { pagoEm: string, forma: string, observacao?: string } } | { erros: Record<string, string> }}
 */
export function lerPagamento({ pagoEm, forma, observacao }, hoje) {
  const erros = {};
  const texto = observacao.trim();

  if (!dataValida(pagoEm)) {
    erros.pagoEm = 'Informe o dia do pagamento.';
  } else if (pagoEm > hoje) {
    erros.pagoEm = 'A data do pagamento não pode estar no futuro.';
  }

  if (!forma) {
    erros.forma = 'Escolha a forma de pagamento.';
  }

  if (texto.length > OBSERVACAO_MAX) {
    erros.observacao = `Use até ${OBSERVACAO_MAX} caracteres.`;
  }

  return Object.keys(erros).length > 0
    ? { erros }
    : { corpo: { pagoEm, forma, ...(texto && { observacao: texto }) } };
}

/**
 * O aviso depois de pagar. Suspensa e sem atraso, a volta da empresa pode levar alguns minutos; a API
 * não diz quem suspendeu, e a suspensão feita pelo MASTER só ele desfaz.
 *
 * @param {{ situacao: string, inadimplenteDesde: string | null }} assinatura a da resposta
 */
export function avisoDoPagamento({ situacao, inadimplenteDesde }) {
  if (situacao !== SUSPENSA) {
    return 'Pagamento registrado.';
  }

  return inadimplenteDesde
    ? 'Pagamento registrado. A empresa segue suspensa: ainda há cobrança vencida.'
    : 'Pagamento registrado. A empresa será reativada em instantes. Se foi o MASTER que suspendeu, só ele reativa.';
}
