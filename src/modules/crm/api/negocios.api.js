/**
 * @file Lista de Negócios (S2-012): `GET /crm/oportunidades`, paginada, sem arquivadas nem lixeira.
 */

/**
 * Uma linha da lista: a oportunidade como na ficha, mais a pessoa, o funil e a etapa. Campo oculto
 * para o papel (valor, probabilidade, status) some da resposta, então é opcional.
 *
 * @typedef {import('./oportunidades.api.js').Oportunidade & {
 *   pessoaNome: string | null,
 *   funilNome: string | null,
 *   etapaNome?: string | null,
 *   ultimaInteracaoEm: string | null,
 *   pontuacao?: import('./pontuacao.api.js').NotaDaPontuacao | null,
 * }} Negocio
 * @typedef {{ itens: Negocio[], total: number, pagina: number, tamanho: number }} PaginaDeNegocios
 */

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {Record<string, string | number>} consulta  `consultaDaLista` (`lib/negocios-lista.js`)
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<PaginaDeNegocios>}
 */
export function listarNegocios(authApi, consulta, options) {
  const query = new URLSearchParams(
    Object.entries(consulta).map(([chave, valor]) => [chave, String(valor)]),
  );

  return authApi.get(`/crm/oportunidades?${query}`, options);
}
