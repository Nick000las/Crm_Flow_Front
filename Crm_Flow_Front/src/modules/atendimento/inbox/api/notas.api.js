/**
 * @file Cliente HTTP das notas internas da conversa e da menção a colega (S2-G03, INB-06 e
 * INB-07). A nota é só da equipe: nunca vira mensagem nem chega ao cliente.
 */
/**
 * @typedef {{
 *   id: string, conversaId: string, texto: string, mencoes: string[],
 *   mencionados: { id: string, nome: string }[], criadaEm: string,
 *   autor: { id: string, nome: string | null } | null,
 * }} NotaInterna
 *
 * @typedef {{ id: string, nome: string, papel: string }} ColegaParaMencao
 */

/** @param {string} conversaId */
const base = (conversaId) => `/atendimento/conversas/${encodeURIComponent(conversaId)}`;

/**
 * As notas da conversa, da mais antiga para a mais nova. Quem não vê a conversa recebe 404.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} conversaId
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<{ itens: NotaInterna[] }>}
 */
export function listarNotas(authApi, conversaId, options) {
  return authApi.get(`${base(conversaId)}/notas`, options);
}

/**
 * Quem pode ser mencionado nesta conversa: colegas ativos que a veem (sem o próprio usuário).
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} conversaId
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<{ itens: ColegaParaMencao[] }>}
 */
export function listarColegasParaMencao(authApi, conversaId, options) {
  return authApi.get(`${base(conversaId)}/colegas-para-mencao`, options);
}

/**
 * DONO e OPERADOR. 201. 400 em `fields.mencoes` se alguém não pode ser mencionado.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} conversaId
 * @param {{ texto: string, mencoes: string[] }} corpo
 * @returns {Promise<NotaInterna>}
 */
export function criarNota(authApi, conversaId, corpo) {
  return authApi.post(`${base(conversaId)}/notas`, corpo);
}
