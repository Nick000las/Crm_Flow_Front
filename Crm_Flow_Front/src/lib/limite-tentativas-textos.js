/**
 * @file Textos do limite de tentativas no login (HTTP 429 `RATE_LIMITED`), mantendo resposta
 * neutra sem expor existência de conta.
 */

/** @type {Readonly<{ mensagemPadrao: string, liberado: string }>} */
export const TEXTOS_LIMITE = Object.freeze({
  mensagemPadrao: 'Muitas tentativas. Tente de novo em alguns minutos.',
  liberado: 'Você já pode tentar de novo.',
});

/**
 * Rótulo do botão enquanto a espera corre.
 * @param {string} tempo tempo já formatado, ex.: '4:59'
 * @returns {string}
 */
export function textoDoBotaoBloqueado(tempo) {
  return `Tente de novo em ${tempo}`;
}

/**
 * @param {number} quantidade
 * @param {string} singular
 * @param {string} plural
 * @returns {string}
 */
function quantidadeComUnidade(quantidade, singular, plural) {
  return `${quantidade} ${quantidade === 1 ? singular : plural}`;
}

/**
 * Frase para leitor de tela com a espera restante.
 * @param {number} minutos
 * @param {number} segundos
 * @returns {string}
 */
export function textoDaEspera(minutos, segundos) {
  const partes = [];

  if (minutos > 0) {
    partes.push(quantidadeComUnidade(minutos, 'minuto', 'minutos'));
  }

  if (segundos > 0 || partes.length === 0) {
    partes.push(quantidadeComUnidade(segundos, 'segundo', 'segundos'));
  }

  const tempo = partes.length === 2 ? `${partes[0]} e ${partes[1]}` : partes[0];

  return `Você poderá tentar de novo em ${tempo}.`;
}
