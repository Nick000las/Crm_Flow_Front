/**
 * @file Cliente HTTP da chave "entender documentos" (`/atendimento/configuracao/entender-documentos`).
 */

/**
 * Se o bot lê os PDFs que o cliente manda (S3-F04). Só DONO com a flag `atendimento.ia`.
 *
 * @typedef {{
 *   ligado: boolean,
 *   limites: {
 *     megabytesPorDocumento: number, paginas: number, caracteres: number,
 *     porConversaNaHora: number, porTenantNoDia: number,
 *   },
 * }} EntenderDocumentos
 */

const BASE = '/atendimento/configuracao/entender-documentos';

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<EntenderDocumentos>}
 */
export function obterEntenderDocumentos(authApi, options) {
  return authApi.get(BASE, options);
}

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {boolean} ligado
 * @returns {Promise<EntenderDocumentos>}
 */
export function salvarEntenderDocumentos(authApi, ligado) {
  return authApi.put(BASE, { ligado });
}
