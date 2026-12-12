/**
 * @file Cliente HTTP da chave "entender imagens" (`/atendimento/configuracao/entender-imagens`).
 */

/**
 * Se o bot lê as fotos que o cliente manda. Só DONO com a flag `atendimento.ia`. `disponivel` diz
 * se o ambiente tem o provedor de visão configurado.
 *
 * @typedef {{
 *   ligado: boolean,
 *   disponivel: boolean,
 *   limites: { porConversaNaHora: number, porTenantNoDia: number, megabytesPorImagem: number },
 * }} EntenderImagens
 */

const BASE = '/atendimento/configuracao/entender-imagens';

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<EntenderImagens>}
 */
export function obterEntenderImagens(authApi, options) {
  return authApi.get(BASE, options);
}

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {boolean} ligado
 * @returns {Promise<EntenderImagens>}
 */
export function salvarEntenderImagens(authApi, ligado) {
  return authApi.put(BASE, { ligado });
}
