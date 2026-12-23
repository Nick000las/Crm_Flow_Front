/**
 * @file Cliente HTTP do rascunho do modo sombra (S1-D01): ler o pendente da conversa e aprovar,
 * editar ou assumir.
 */
/**
 * @typedef {{
 *   id: string,
 *   conversaId: string,
 *   rodadaId: string,
 *   estado: string,
 *   texto: string | null,
 *   textoEditado: string | null,
 *   motivo: string | null,
 *   criadoEm: string,
 *   decididoEm: string | null,
 *   decididoPor: { id: string, nome: string | null } | null,
 *   mensagemId: string | null,
 * }} Rascunho
 */

/** @param {string} conversaId */
const daConversa = (conversaId) => `/atendimento/conversas/${encodeURIComponent(conversaId)}`;

/**
 * @param {string} conversaId
 * @param {string} rascunhoId
 * @param {string} acao
 */
const daAcao = (conversaId, rascunhoId, acao) =>
  `${daConversa(conversaId)}/rascunhos/${encodeURIComponent(rascunhoId)}/${acao}`;

/**
 * O rascunho pendente da conversa, ou `null`.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} conversaId
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<{ rascunho: Rascunho | null }>}
 */
export function obterRascunho(authApi, conversaId, options) {
  return authApi.get(`${daConversa(conversaId)}/rascunho`, options);
}

/**
 * `aprovar` e `assumir` vão sem corpo; `editar` leva `{ texto }`. 409 com `details.codigo` e 422
 * `JANELA_FECHADA` (o rascunho continua pendente). 503 `QUEUE_UNAVAILABLE` (R-25): a fila de envio
 * está fora, nada saiu e o rascunho continua pendente (`details.codigo = 'fila_indisponivel'`).
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} conversaId
 * @param {{ acao: 'aprovar' | 'editar' | 'assumir', rascunhoId: string, texto?: string }} pedido
 * @returns {Promise<{ rascunho: Rascunho | null, responsavelId: string | null,
 *   envio?: { mensagemId: string, envioEstado: string | null, statusEntrega: string | null,
 *     erroCodigo: string | null, erroMotivo: string | null } }>}
 *   Back anterior ao R-25: `envio.envioEstado: 'falhou'` vinha com 200 (decidido sem enviar).
 */
export function decidirRascunho(authApi, conversaId, { acao, rascunhoId, texto }) {
  return authApi.post(daAcao(conversaId, rascunhoId, acao), texto === undefined ? {} : { texto });
}
