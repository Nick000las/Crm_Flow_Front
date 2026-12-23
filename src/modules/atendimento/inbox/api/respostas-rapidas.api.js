/**
 * @file Cliente HTTP das respostas rápidas do inbox (S2-G03, INB-05): o catálogo da empresa, usado
 * pelo "/" do compositor e gerenciado pelo DONO.
 */
/**
 * @typedef {{ id: string, atalho: string, titulo: string, texto: string, ativa: boolean }} RespostaRapida
 * @typedef {{ itens: RespostaRapida[], limite: number }} CatalogoDeRespostas
 */

const BASE = '/atendimento/respostas-rapidas';

/** @param {string} id */
const item = (id) => `${BASE}/${encodeURIComponent(id)}`;

/**
 * A equipe lê só as ativas; a gestão pede também as desativadas.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ incluirDesativadas?: boolean }} [filtro]
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<CatalogoDeRespostas>}
 */
export function listarRespostasRapidas(authApi, { incluirDesativadas = false } = {}, options) {
  return authApi.get(incluirDesativadas ? `${BASE}?incluirDesativadas=true` : BASE, options);
}

/**
 * Só o DONO. 201. 409 em `fields.atalho` (já existe); 400 (catálogo cheio, variável inválida).
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ atalho: string, titulo: string, texto: string }} corpo
 * @returns {Promise<RespostaRapida>}
 */
export function criarRespostaRapida(authApi, corpo) {
  return authApi.post(BASE, corpo);
}

/**
 * Só o DONO: atalho, título, texto, desativar ou reativar.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} id
 * @param {{ atalho?: string, titulo?: string, texto?: string, ativa?: boolean }} parcial
 * @returns {Promise<RespostaRapida>}
 */
export function editarRespostaRapida(authApi, id, parcial) {
  return authApi.patch(item(id), parcial);
}

/**
 * Só o DONO.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} id
 * @returns {Promise<{ id: string, apagada: boolean }>}
 */
export function apagarRespostaRapida(authApi, id) {
  return authApi.delete(item(id));
}
