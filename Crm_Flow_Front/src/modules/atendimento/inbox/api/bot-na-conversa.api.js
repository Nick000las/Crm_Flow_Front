/**
 * @file Cliente HTTP do bot na conversa (S1-D07): o estado (calado por quê), devolver a conversa
 * ao bot e pausar o bot com prazo.
 */

/**
 * @typedef {{ id: string, nome: string | null }} PessoaDoBot
 *
 * @typedef {{
 *   conversaId: string,
 *   ligado: boolean,
 *   modoIa: 'shadow' | 'autopilot' | 'desativado',
 *   calado: boolean,
 *   motivo: string | null,
 *   pausa: { ate: string, por: PessoaDoBot | null } | null,
 *   devolvido: { em: string, por: PessoaDoBot | null } | null,
 *   aguardandoHumano: boolean,
 *   humanoNaConversa: boolean,
 *   pausadoPorLoop: boolean,
 *   podeDevolver: boolean,
 *   podePausar: boolean,
 *   quemResponde?: QuemResponde,
 * }} BotDaConversa  `ligado`: a flag de IA e a chave do bot (geral e do canal)
 *
 * @typedef {{
 *   responde: 'bot' | 'humano' | 'ninguem',
 *   motivo: string,
 *   regraAplicada: string,
 *   observa: boolean,
 * }} QuemResponde  quem responde a conversa e por quê (S2-AJ04), separado da etapa do funil
 */

/** @param {string} conversaId */
const doBot = (conversaId) => `/atendimento/conversas/${encodeURIComponent(conversaId)}/bot`;

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} conversaId
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<{ bot: BotDaConversa }>}
 */
export function obterBotDaConversa(authApi, conversaId, options) {
  return authApi.get(doBot(conversaId), options);
}

/**
 * Devolve a conversa ao bot: ele volta a responder na próxima mensagem do cliente. 409
 * `conversa_resolvida` se a conversa foi encerrada.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} conversaId
 * @returns {Promise<{ bot: BotDaConversa }>}
 */
export function devolverAoBot(authApi, conversaId) {
  return authApi.post(`${doBot(conversaId)}/devolver`, {});
}

/**
 * Pausa o bot por `minutos` (modo `desativado` com prazo). Já pausado: troca o prazo.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} conversaId
 * @param {number} minutos
 * @returns {Promise<{ bot: BotDaConversa }>}
 */
export function pausarBot(authApi, conversaId, minutos) {
  return authApi.post(`${doBot(conversaId)}/pausar`, { minutos });
}
