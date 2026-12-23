/**
 * @file Cliente HTTP das páginas importadas por URL na base de conhecimento (S2-C02):
 * `/atendimento/conhecimento/documentos`. Só DONO com a flag `atendimento.ia`.
 */
/**
 * @typedef {{
 *   id: string, nome: string, tipo: string, estado: 'enviado' | 'processando' | 'pronto' | 'erro',
 *   motivoErro: string | null, versao: number, totalTrechos: number, origem: 'arquivo' | 'url',
 *   url: string | null, urlCanonica: string | null, importadoEm: string | null,
 * }} DocumentoDaBase
 * @typedef {{ documento: DocumentoDaBase, criado: boolean, mudou: boolean, truncado: boolean }} ResultadoDaImportacao
 */

const BASE = '/atendimento/conhecimento/documentos';

/**
 * Documentos da base (arquivos e páginas) e os limites.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<{ itens: DocumentoDaBase[], limites: Record<string, number> }>}
 */
export function listarDocumentos(authApi, options) {
  return authApi.get(BASE, options);
}

/**
 * 201 (página nova) ou 200 (a URL já existia e foi reimportada). 400 com `details.motivo`;
 * 409, 429 e 503 para limite e armazenamento.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} url
 * @returns {Promise<ResultadoDaImportacao>}
 */
export function importarPagina(authApi, url) {
  return authApi.post(`${BASE}/importar-url`, { url });
}

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} id
 * @returns {Promise<ResultadoDaImportacao>}
 */
export function reimportarPagina(authApi, id) {
  return authApi.post(`${BASE}/${encodeURIComponent(id)}/reimportar`, {});
}

/**
 * S2-C05: validade (AAAA-MM-DD ou `null`), arquivamento e categoria de um documento. Só DONO.
 * 400 com a data inválida; 404 se o documento não existe.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} id
 * @param {{ validoAte: string | null, arquivado: boolean, categoria: string }} corpo
 * @returns {Promise<DocumentoDaBase>}
 */
export function atualizarConfiguracaoDoDocumento(authApi, id, corpo) {
  return authApi.put(`${BASE}/${encodeURIComponent(id)}`, corpo);
}

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} id
 */
export function excluirDocumento(authApi, id) {
  return authApi.delete(`${BASE}/${encodeURIComponent(id)}`);
}
