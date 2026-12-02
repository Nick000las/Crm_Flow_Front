/**
 * @file Cliente HTTP de canais do WhatsApp no módulo Atendimento (listagem, criação e atualização sem retorno de token).
 */
/**
 * Canais do WhatsApp (B6). Só DONO/MASTER. O token nunca volta do back.
 *
 * @typedef {{
 *   id: string,
 *   tipo: 'whatsapp',
 *   nome: string,
 *   numeroExibicao: string | null,
 *   phoneNumberId: string,
 *   wabaId: string | null,
 *   estado: 'ativo' | 'inativo' | 'erro',
 *   tokenConfigurado: boolean,
 *   criadoEm: string,
 *   atualizadoEm: string,
 * }} Canal
 */

const BASE = '/atendimento/canais';

/**
 * Mais antigo primeiro.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<Canal[]>}
 */
export function listarCanais(authApi, options) {
  return authApi.get(BASE, options);
}

/**
 * 201. 409 em `fields.phoneNumberId`; 400 em `fields.estado` (ativar sem token).
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {Record<string, string>} corpo
 * @returns {Promise<Canal>}
 */
export function criarCanal(authApi, corpo) {
  return authApi.post(BASE, corpo);
}

/**
 * Parcial (ao menos um campo). `token: null` remove o token (canal fora de `ativo`).
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} id
 * @param {Record<string, string | null>} parcial
 * @returns {Promise<Canal>}
 */
export function atualizarCanal(authApi, id, parcial) {
  return authApi.put(`${BASE}/${encodeURIComponent(id)}`, parcial);
}
