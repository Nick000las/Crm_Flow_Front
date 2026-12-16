/**
 * @file Cliente HTTP da moderação da conversa (S2-G08, INB-09 e INB-10): bloqueio do contato
 * (bot, automações e follow-up calam; a equipe segue atendendo) e marca de mensagem ofensiva.
 */

/**
 * @typedef {{ id: string, acao: 'bloqueio' | 'desbloqueio', criadoEm: string, usuario: { id: string, nome: string | null } | null }} EventoDoBloqueio
 * @typedef {{
 *   bloqueado: boolean, bloqueadoEm: string | null,
 *   bloqueadoPor: { id: string, nome: string | null } | null,
 *   auditoria: EventoDoBloqueio[],
 * }} BloqueioDoContato
 * @typedef {{ id: string, ofensiva: boolean, ofensivaEm: string | null, marcadaPor: unknown }} MarcaOfensiva
 */

/** @param {string} conversaId */
const caminhoDoBloqueio = (conversaId) =>
  `/atendimento/conversas/${encodeURIComponent(conversaId)}/contato/bloqueio`;

/**
 * MASTER, DONO e OPERADOR que veem a conversa.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} conversaId
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<BloqueioDoContato>}
 */
export function obterBloqueioDoContato(authApi, conversaId, options) {
  return authApi.get(caminhoDoBloqueio(conversaId), options);
}

/**
 * DONO e OPERADOR. Quem já está no estado pedido não gera evento.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} conversaId
 * @param {boolean} bloqueado
 * @returns {Promise<BloqueioDoContato>}
 */
export function definirBloqueioDoContato(authApi, conversaId, bloqueado) {
  return authApi.put(caminhoDoBloqueio(conversaId), { bloqueado });
}

/**
 * DONO e OPERADOR. Só a mensagem recebida (400 nas outras); nada é apagado.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} mensagemId
 * @param {boolean} ofensiva
 * @returns {Promise<MarcaOfensiva>}
 */
export function definirMensagemOfensiva(authApi, mensagemId, ofensiva) {
  return authApi.put(`/atendimento/mensagens/${encodeURIComponent(mensagemId)}/ofensiva`, {
    ofensiva,
  });
}
