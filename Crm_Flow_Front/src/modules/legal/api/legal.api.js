/**
 * @file Chamadas do tenant às rotas de aceite legal (M2): pendências, aceite e caminho do texto.
 * Respondem mesmo com aceite pendente.
 */

/**
 * `{ pendentes, aguardandoDono, agendados }`.
 *
 * @param {{ get(path: string, options?: object): Promise<any> }} authApi
 * @param {{ signal?: AbortSignal }} [options]
 */
export function buscarPendenciasLegais(authApi, { signal } = {}) {
  return authApi.get('/legal/pendencias', { signal });
}

/**
 * 201 aceite novo; 200 já estava aceito (clique duplo é seguro).
 *
 * @param {{ post(path: string, json?: unknown): Promise<any> }} authApi
 * @param {string} documentoId
 */
export function aceitarDocumentoLegal(authApi, documentoId) {
  return authApi.post('/legal/aceites', { documentoId });
}

/** @param {string} documentoId */
export function caminhoDoDocumentoLegal(documentoId) {
  return `/legal/documentos/${encodeURIComponent(documentoId)}`;
}
