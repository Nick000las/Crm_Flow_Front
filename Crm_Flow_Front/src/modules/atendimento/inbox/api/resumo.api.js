/**
 * @file Cliente HTTP do resumo do transbordo (S1-D05, TRA-03): motivo, resumo e dados coletados.
 */

/**
 * @typedef {{
 *   transbordo: null,
 * } | {
 *   transbordo: { desde: string, gatilho: string | null, motivo: string | null, termo: string | null },
 *   intencao: string | null,
 *   resumo: { origem: 'ia' | 'mensagens', linhas: string[] },
 *   podeResumirComIa: boolean,
 *   dados: {
 *     situacao: 'ok' | 'sem_pessoa' | 'sem_acesso',
 *     itens: { chave: string, rotulo: string, tipo: string, valor: string }[],
 *   },
 * }} ResumoDoTransbordo
 */

/** @param {string} conversaId */
const rota = (conversaId) =>
  `/atendimento/conversas/${encodeURIComponent(conversaId)}/resumo-do-transbordo`;

/**
 * Não gasta IA: traz o resumo da IA só se alguém já o pediu. 404 para conversa que o leitor não vê.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} conversaId
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<ResumoDoTransbordo>}
 */
export function obterResumoDoTransbordo(authApi, conversaId, options) {
  return authApi.get(rota(conversaId), options);
}

/**
 * Pede o texto à IA (DONO e OPERADOR). IA barrada ou com falha: volta o resumo sem IA, sem erro.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} conversaId
 * @returns {Promise<ResumoDoTransbordo>}
 */
export function gerarResumoDoTransbordo(authApi, conversaId) {
  return authApi.post(rota(conversaId), {});
}
