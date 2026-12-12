/**
 * @file Cliente HTTP das sugestões de ação do bot na conversa (S2-A01, S2-A15): listar, aprovar e
 * rejeitar com motivo. Quem decide é o proprietário ou a equipe de atendimento; o back confere.
 */

/**
 * @typedef {{
 *   id: string, conversaId: string, ferramenta: string, autonomia: string,
 *   situacao: 'sugerida' | 'aprovada' | 'rejeitada' | 'recusada' | 'executada' | 'falhou' | 'observada' | null,
 *   codigo: string | null, resumo: string | null, criadaEm: string,
 *   decisao: { por: { id: string, nome: string | null }, em: string,
 *     motivo: string | null, motivoTexto: string | null } | null,
 * }} SugestaoDoBot
 */

/** @param {string} conversaId */
const daConversa = (conversaId) =>
  `/atendimento/conversas/${encodeURIComponent(conversaId)}/ferramentas`;

/**
 * As sugestões da conversa, da mais nova para a mais antiga.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} conversaId
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<{ itens: SugestaoDoBot[] }>}
 */
export function listarSugestoes(authApi, conversaId, options) {
  return authApi.get(daConversa(conversaId), options);
}

/**
 * Aprova: o back confere tudo de novo e executa uma vez. 409 `ja_decidida` se outra pessoa foi
 * antes. A resposta traz a situação final (`executada`, `recusada` ou `falhou`).
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} conversaId
 * @param {string} chamadaId
 * @returns {Promise<SugestaoDoBot>}
 */
export function aprovarSugestao(authApi, conversaId, chamadaId) {
  return authApi.post(`${daConversa(conversaId)}/${encodeURIComponent(chamadaId)}/aprovar`, {});
}

/**
 * Rejeita com o motivo (lista fechada) e um texto curto opcional. Nada executa.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} conversaId
 * @param {string} chamadaId
 * @param {{ motivo: string, texto?: string }} corpo
 * @returns {Promise<SugestaoDoBot>}
 */
export function rejeitarSugestao(authApi, conversaId, chamadaId, corpo) {
  return authApi.post(`${daConversa(conversaId)}/${encodeURIComponent(chamadaId)}/rejeitar`, corpo);
}
