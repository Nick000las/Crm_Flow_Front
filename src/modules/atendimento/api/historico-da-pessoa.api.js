/**
 * @file Cliente HTTP da linha do tempo da pessoa (S2-E04): `GET /atendimento/pessoas/:id/historico`,
 * paginado por cursor (50 por página no máximo). Só DONO e OPERADOR com a caixa de entrada.
 */

/**
 * @typedef {{
 *   tipo: string, data: string, titulo: string, referenciaId: string,
 * }} EventoDoHistorico
 * @typedef {{ itens: EventoDoHistorico[], proximoCursor: string | null }} PaginaDoHistorico
 */

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} pessoaId
 * @param {{ tipo?: string, cursor?: string | null, limite?: number }} filtro
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<PaginaDoHistorico>}
 */
export function listarHistoricoDaPessoa(authApi, pessoaId, filtro, options) {
  const query = new URLSearchParams();

  if (filtro.tipo) {
    query.set('tipo', filtro.tipo);
  }

  if (filtro.cursor) {
    query.set('cursor', filtro.cursor);
  }

  if (filtro.limite) {
    query.set('limite', String(filtro.limite));
  }

  const texto = query.toString();
  const caminho = `/atendimento/pessoas/${encodeURIComponent(pessoaId)}/historico`;

  return authApi.get(texto ? `${caminho}?${texto}` : caminho, options);
}
