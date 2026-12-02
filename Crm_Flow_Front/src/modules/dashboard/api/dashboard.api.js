/**
 * @file Cliente HTTP do Dashboard: lê os quadros que o usuário pode abrir para o atalho "Seus
 * quadros".
 */

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 */
export function listarQuadros(authApi, options) {
  return authApi.get('/kanban/boards', options);
}
