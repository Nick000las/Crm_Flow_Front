/**
 * @file Cliente HTTP da pesquisa de satisfação após o atendimento (S2-F04): a configuração e o
 * resumo do período (só DONO) e a pesquisa de uma conversa, para o painel da conversa.
 */

/**
 * @typedef {{ ativo: boolean, texto: string }} CorpoDaPesquisa
 * @typedef {CorpoDaPesquisa & { fonte: 'tenant' | 'padrao', versao: number }} ConfiguracaoDaPesquisa
 * @typedef {{
 *   dias: number, desde: string, enviadas: number, respondidas: number,
 *   media: number | null, taxaDeResposta: number | null, distribuicao: Record<string, number>,
 * }} ResumoDaPesquisa
 * @typedef {'aberta' | 'respondida' | 'sem_resposta' | 'janela_fechada' | 'opt_out' | 'falhou'
 *   | 'pendente' | 'expirada'} SituacaoDaPesquisa
 * @typedef {{
 *   situacao: SituacaoDaPesquisa, nota: number | null,
 *   enviadaEm: string | null, respondidaEm: string | null,
 * }} PesquisaDaConversa
 */

const BASE = '/atendimento/configuracoes/pesquisa-de-satisfacao';

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<ConfiguracaoDaPesquisa>}
 */
export function obterConfiguracaoDaPesquisa(authApi, options) {
  return authApi.get(BASE, options);
}

/**
 * Grava (só DONO). 409 quando `versaoAtual` não bate; 400 com a mensagem do campo `texto`.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {CorpoDaPesquisa & { versaoAtual?: number }} corpo
 * @returns {Promise<ConfiguracaoDaPesquisa>}
 */
export function salvarConfiguracaoDaPesquisa(authApi, corpo) {
  return authApi.put(BASE, corpo);
}

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {number} dias  7, 30 ou 90
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<ResumoDaPesquisa>}
 */
export function obterResumoDaPesquisa(authApi, dias, options) {
  return authApi.get(`${BASE}/resumo?dias=${encodeURIComponent(dias)}`, options);
}

/**
 * A pesquisa da conversa, ou `null` se não houve.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} conversaId
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<PesquisaDaConversa | null>}
 */
export function obterPesquisaDaConversa(authApi, conversaId, options) {
  return authApi.get(
    `/atendimento/conversas/${encodeURIComponent(conversaId)}/pesquisa-de-satisfacao`,
    options,
  );
}
