/**
 * @file Pagamento de uma cobrança da assinatura (M9.4), registrado à mão pelo DONO: sempre o total. E o
 * aviso de quem pode voltar a ter acesso depois. Puro.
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

const SUSPENSA_PELO_MASTER = 'master';

/** Por que segue sem acesso, e quem a traz de volta. @param {{ suspensaPor?: string | null }} assinatura */
export function textoDaSuspensao({ suspensaPor }) {
  if (suspensaPor === SUSPENSA_PELO_MASTER) {
    return 'Foi suspensa pela Matiz e só volta pelo painel do MASTER.';
  }

  return suspensaPor === 'regua' ? 'Volta quando não houver mais nada vencido.' : null;
}

/**
 * O aviso depois de uma ação que pode reativar a empresa: pagar, adiar e o desconto de 100%. A volta
 * pode levar alguns minutos, e a suspensão feita pelo MASTER só ele desfaz.
 *
 * @param {string} feito "Pagamento registrado."
 * @param {{ situacao: string, inadimplenteDesde: string | null, suspensaPor?: string | null }} assinatura a da resposta
 */
export function avisoComReativacao(feito, { situacao, inadimplenteDesde, suspensaPor }) {
  if (situacao !== SUSPENSA) {
    return feito;
  }

  if (suspensaPor === SUSPENSA_PELO_MASTER) {
    return `${feito} A empresa foi suspensa pela Matiz e só volta pelo painel do MASTER.`;
  }

  return inadimplenteDesde
    ? `${feito} A empresa segue suspensa: ainda há cobrança vencida.`
    : `${feito} A empresa será reativada em instantes.`;
}
