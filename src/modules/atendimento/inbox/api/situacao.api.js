/**
 * @file Cliente HTTP da situação da conversa (S2-G05, INB-15): resolver, marcar como pendente,
 * adiar (atalho ou data) e retomar. Uma rota só: `PATCH .../conversas/:id/situacao`.
 */

/**
 * @typedef {'nenhuma' | 'pendente' | 'adiada'} SituacaoDaConversa
 *
 * @typedef {{
 *   conversaId: string, status: string, situacao: SituacaoDaConversa,
 *   adiadaAte: string | null, alterou: boolean,
 * }} EstadoDaSituacao
 */

/** @param {string} conversaId */
const caminho = (conversaId) => `/atendimento/conversas/${encodeURIComponent(conversaId)}/situacao`;

/**
 * DONO e OPERADOR. `alterou: false` se já estava assim. 409 se a conversa está resolvida (só
 * `resolver` aceita); 400 se a data do adiamento não vale (passada ou além de um ano).
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} conversaId
 * @param {{ acao: 'resolver' | 'pendente' | 'retomar' } | { acao: 'adiar', atalho?: string, ate?: string }} corpo
 * @returns {Promise<EstadoDaSituacao>}
 */
export function alterarSituacao(authApi, conversaId, corpo) {
  return authApi.patch(caminho(conversaId), corpo);
}
