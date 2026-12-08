/**
 * @file Regra pura da espera para juntar mensagens: validação antes do envio.
 */

/**
 * Mensagem de erro do campo, ou `null`. Só retorno antes do envio; a regra de verdade é a da API.
 *
 * @param {string} valor  o que está no campo
 * @param {{ minimo: number, maximo: number }} limites
 * @returns {string | null}
 */
export function validarEspera(valor, { minimo, maximo }) {
  const segundos = valor.trim() === '' ? NaN : Number(valor);
  const dentro = Number.isInteger(segundos) && segundos >= minimo && segundos <= maximo;

  return dentro ? null : `Use um número inteiro de ${minimo} a ${maximo} segundos.`;
}
