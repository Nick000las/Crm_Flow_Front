/**
 * @file Cliente HTTP da assinatura do atendente (S2-G08, INB-08): o padrão do tenant (só DONO), a
 * preferência de cada atendente e o que vale para quem pergunta.
 */

/**
 * @typedef {{
 *   padraoDoTenant: boolean | null, preferenciaDoUsuario: boolean | null,
 *   ativaParaVoce: boolean, nomeNaAssinatura: string | null,
 * }} AssinaturaDoAtendente
 */

const BASE = '/atendimento/assinatura';

/**
 * MASTER, DONO e OPERADOR.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<AssinaturaDoAtendente>}
 */
export function obterAssinatura(authApi, options) {
  return authApi.get(BASE, options);
}

/**
 * Só o DONO: se a assinatura vale por padrão na empresa.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {boolean} ativa
 * @returns {Promise<AssinaturaDoAtendente>}
 */
export function definirPadraoDaAssinatura(authApi, ativa) {
  return authApi.put(BASE, { ativa });
}

/**
 * DONO e OPERADOR: a preferência de quem chama. `null` volta a seguir o padrão da empresa.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {boolean | null} ativa
 * @returns {Promise<AssinaturaDoAtendente>}
 */
export function definirMinhaAssinatura(authApi, ativa) {
  return authApi.put(`${BASE}/minha`, { ativa });
}
