/**
 * @file Cliente HTTP das promessas proibidas do bot
 * (`/atendimento/configuracao/promessas-proibidas`).
 */

/**
 * A lista própria do dono, a padrão e os termos lidos das instruções (as duas só para leitura). Só
 * DONO com a flag `atendimento.ia`.
 *
 * @typedef {{
 *   promessas: string[],
 *   padrao: { codigo: string, descricao: string }[],
 *   dasInstrucoes: string[],
 *   limites: { itens: number, caracteresMin: number, caracteresMax: number },
 * }} PromessasProibidas
 */

const BASE = '/atendimento/configuracao/promessas-proibidas';

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<PromessasProibidas>}
 */
export function obterPromessas(authApi, options) {
  return authApi.get(BASE, options);
}

/**
 * Substitui a lista inteira; vazia apaga.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string[]} promessas
 * @returns {Promise<PromessasProibidas>}
 */
export function salvarPromessas(authApi, promessas) {
  return authApi.put(BASE, { promessas });
}
