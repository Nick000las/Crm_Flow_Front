/**
 * @file Cliente HTTP da chave do bot no módulo Atendimento (geral e por canal, só DONO).
 */

/**
 * @typedef {{
 *   id: string,
 *   nome: string,
 *   estado: 'ativo' | 'inativo' | 'erro',
 *   ligado: boolean,
 * }} CanalDoBot
 *
 * @typedef {{ ligado: boolean, canais: CanalDoBot[] }} ConfiguracaoDoBot
 */

const BASE = '/atendimento/configuracao/bot';

/**
 * Chave geral e canais numa resposta só.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<ConfiguracaoDoBot>}
 */
export function obterConfiguracaoBot(authApi, options) {
  return authApi.get(BASE, options);
}

/**
 * Liga ou desliga o bot geral. Devolve a configuração inteira.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {boolean} ligado
 * @returns {Promise<ConfiguracaoDoBot>}
 */
export function definirBotGeral(authApi, ligado) {
  return authApi.put(BASE, { ligado });
}

/**
 * Liga ou desliga o bot num canal. 404 se o canal não for do tenant.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} canalId
 * @param {boolean} ligado
 * @returns {Promise<ConfiguracaoDoBot>}
 */
export function definirBotDoCanal(authApi, canalId, ligado) {
  return authApi.put(`${BASE}/canais/${encodeURIComponent(canalId)}`, { ligado });
}
