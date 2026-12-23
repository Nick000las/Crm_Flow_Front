/**
 * @file Cliente HTTP de leitura das pendências de anonimização LGPD entre módulos.
 */
/**
 * Pendências de anonimização (B8). Só DONO/MASTER da empresa do token
 * (OPERADOR e MASTER sem empresa escolhida: 403). Só leitura: o sistema
 * tenta de novo sozinho.
 *
 * @typedef {import('../lib/pendencias-anonimizacao.js').PendenciaAnonimizacao} PendenciaAnonimizacao
 */

/**
 * As não concluídas; lista vazia é o normal.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<PendenciaAnonimizacao[]>}
 */
export function listarPendenciasDeAnonimizacao(authApi, options) {
  return authApi.get('/anonimizacoes/pendentes', options);
}
