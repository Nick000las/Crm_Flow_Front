/**
 * @file Cliente HTTP da espera para juntar mensagens
 * (`/atendimento/configuracao/espera-para-agrupar`).
 */

/**
 * Quanto o bot espera depois da última mensagem do cliente, para responder tudo de uma vez. Só DONO
 * com a flag `atendimento.ia`.
 *
 * @typedef {{ segundos: number, padrao: number, minimo: number, maximo: number }} EsperaParaAgrupar
 */

const BASE = '/atendimento/configuracao/espera-para-agrupar';

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<EsperaParaAgrupar>}
 */
export function obterEspera(authApi, options) {
  return authApi.get(BASE, options);
}

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {number} segundos
 * @returns {Promise<EsperaParaAgrupar>}
 */
export function salvarEspera(authApi, segundos) {
  return authApi.put(BASE, { segundos });
}
