/**
 * @file Cliente HTTP das instruções do bot (`/atendimento/configuracao/instrucoes`): texto livre do dono.
 */

/**
 * Instruções em linguagem natural (CFG-04). Só DONO com a flag `atendimento.ia`.
 *
 * @typedef {{ instrucoes: string, limite: number }} InstrucoesDoBot
 */

const BASE = '/atendimento/configuracao/instrucoes';

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<InstrucoesDoBot>}
 */
export function obterInstrucoes(authApi, options) {
  return authApi.get(BASE, options);
}

/**
 * Grava o texto inteiro; vazio apaga. Devolve o texto gravado e o limite.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} instrucoes
 * @returns {Promise<InstrucoesDoBot>}
 */
export function salvarInstrucoes(authApi, instrucoes) {
  return authApi.put(BASE, { instrucoes });
}
