/**
 * @file Cliente HTTP do comportamento do bot (S2-G09), pela rota genérica da configuração por
 * tenant: irritação vira transbordo, resposta citada, resposta longa dividida e "ainda está aí?".
 */

/**
 * @typedef {{
 *   irritacaoVaiParaHumano: boolean,
 *   responderCitando: boolean,
 *   dividirRespostaLonga: boolean,
 *   aindaEstaAi: { ligado: boolean, minutos: number, texto: string },
 * }} ComportamentoDoBot
 * @typedef {{ valor: ComportamentoDoBot, versao: number, fonte: string }} ConfiguracaoDoComportamento
 */

const ROTA = '/configuracoes/atendimento.bot.comportamento';

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<ConfiguracaoDoComportamento>}
 */
export function obterComportamentoDoBot(authApi, options) {
  return authApi.get(ROTA, options);
}

/**
 * Grava tudo de uma vez (só DONO). 409 quando `versaoAtual` não bate; 400 com o formato.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ valor: ComportamentoDoBot, versaoAtual?: number }} corpo
 * @returns {Promise<ConfiguracaoDoComportamento>}
 */
export function salvarComportamentoDoBot(authApi, corpo) {
  return authApi.put(ROTA, corpo);
}
