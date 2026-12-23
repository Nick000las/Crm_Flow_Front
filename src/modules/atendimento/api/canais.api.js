/**
 * @file Cliente HTTP de canais do WhatsApp no módulo Atendimento (listagem, criação e atualização sem
 * retorno de token) e da qualidade do número na Meta (S3-D04).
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
 *   filaId: string | null,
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

/**
 * Só o DONO: a fila em que as conversas novas do número entram (`null` = a padrão).
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} id
 * @param {string | null} filaId
 * @returns {Promise<Canal>}
 */
export function definirFilaDoCanal(authApi, id, filaId) {
  return authApi.put(`${BASE}/${encodeURIComponent(id)}/fila`, { filaId });
}

/**
 * Qualidade do número (S3-D04). `qualidade` é o `quality_rating` da Meta; `pausa` é a pausa que
 * vale para os envios automáticos (já com a retomada manual).
 *
 * @typedef {{
 *   canalId: string,
 *   qualidade: 'GREEN' | 'YELLOW' | 'RED' | 'UNKNOWN',
 *   qualidadeEm: string | null,
 *   qualidadeOrigem: 'graph' | 'webhook' | null,
 *   limite: string | null,
 *   ultimoEvento: string | null,
 *   verificadoEm: string | null,
 *   errosAltos: boolean,
 *   nivel: 'nenhuma' | 'parcial' | 'total',
 *   nivelDesde: string | null,
 *   pausa: 'nenhuma' | 'parcial' | 'total',
 *   liberadoAte: 'parcial' | 'total' | null,
 *   liberadoEm: string | null,
 * }} QualidadeDoCanal
 */

/**
 * DONO/MASTER: a qualidade de cada canal do tenant.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<QualidadeDoCanal[]>}
 */
export function listarQualidadeDosCanais(authApi, options) {
  return authApi.get(`${BASE}/qualidade`, options);
}

/**
 * DONO/MASTER: relê na Meta agora (repetido em menos de 1 min devolve o gravado).
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} id
 * @returns {Promise<QualidadeDoCanal>}
 */
export function verificarQualidadeDoCanal(authApi, id) {
  return authApi.post(`${BASE}/${encodeURIComponent(id)}/qualidade/verificar`, {});
}

/**
 * Só o DONO: retoma os envios automáticos até o nível atual. 409 se não há pausa.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} id
 * @returns {Promise<QualidadeDoCanal>}
 */
export function retomarEnviosAutomaticos(authApi, id) {
  return authApi.post(`${BASE}/${encodeURIComponent(id)}/qualidade/retomar`, {});
}
