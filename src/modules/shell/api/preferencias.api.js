/**
 * @file Cliente HTTP das preferências do usuário logado (`/auth/preferencias`): hoje, só o menu.
 */
/**
 * Preferências do menu, por usuário no servidor.
 *
 * @typedef {{ menu: { recolhido: boolean, gruposAbertos: string[] } }} Preferencias
 */

/**
 * `GET /auth/preferencias`. Quem nunca salvou recebe o padrão (`recolhido: false`,
 * `gruposAbertos: []`).
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<Preferencias>}
 */
export function buscarPreferencias(authApi, options) {
  return authApi.get('/auth/preferencias', options);
}

/**
 * `PUT /auth/preferencias`, parcial: mescla o que vier. `gruposAbertos` enviado SUBSTITUI a lista
 * anterior. Responde com as preferências completas.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ menu: { recolhido?: boolean, gruposAbertos?: string[] } }} corpo
 * @returns {Promise<Preferencias>}
 */
export function salvarPreferencias(authApi, corpo) {
  return authApi.put('/auth/preferencias', corpo);
}
