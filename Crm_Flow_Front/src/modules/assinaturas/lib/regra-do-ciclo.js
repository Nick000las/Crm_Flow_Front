/**
 * @file A regra "Troca de plano e cancelamento" (M9.2, `assinaturas.ciclo`): valores padrão, opções e o
 * texto em português. Só uma fica ativa. Puro.
 */

/** Regra de dinheiro: só ativa com a confirmação da prévia. */
export const TIPO_CICLO = Object.freeze({ tipo: 'assinaturas.ciclo', sensivel: true });
export const NOME_DA_REGRA = 'Troca de plano e cancelamento';

/** O que o back aplica sem regra ativa. */
export const REGRA_PADRAO = Object.freeze({
  rateio: true,
  upgrade: 'imediato',
  downgrade: 'fim_do_ciclo',
  cancelamento: 'fim_do_periodo',
});

const EFEITOS = Object.freeze({ imediato: 'Na hora', fim_do_ciclo: 'Na próxima renovação' });
const CANCELAMENTOS = Object.freeze({
  fim_do_periodo: 'No fim do período atual',
  imediato: 'Na hora, sem reembolso',
});
const opcoes = (rotulos) => Object.entries(rotulos).map(([valor, rotulo]) => ({ valor, rotulo }));

export const OPCOES_DE_EFEITO = Object.freeze(opcoes(EFEITOS));
export const OPCOES_DE_CANCELAMENTO = Object.freeze(opcoes(CANCELAMENTOS));

export const rotuloDoEfeito = (efeito) => EFEITOS[efeito] ?? efeito;

const minuscula = (texto) => texto.charAt(0).toLowerCase() + texto.slice(1);

/** @param {typeof REGRA_PADRAO} dados */
export function descreverRegra({ rateio, upgrade, downgrade, cancelamento }) {
  return [
    `Plano mais caro vale ${minuscula(rotuloDoEfeito(upgrade))}; mais barato, ${minuscula(rotuloDoEfeito(downgrade))}.`,
    `Na troca na hora, a diferença dos dias que faltam ${rateio ? 'é cobrada ou vira crédito' : 'não é acertada'}.`,
    `O cancelamento vale ${minuscula(CANCELAMENTOS[cancelamento] ?? cancelamento)}.`,
  ].join(' ');
}
