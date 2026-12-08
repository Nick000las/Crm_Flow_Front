/**
 * @file Cliente HTTP do prazo de aprovação (`/atendimento/configuracao/prazo-aprovacao`).
 */

/**
 * O que fazer se ninguém aprovar o rascunho do bot (S1-D02). Só DONO com a flag `atendimento.ia`.
 *
 * @typedef {{
 *   prazoMinutos: number | null,
 *   acao: 'segurar' | 'avisar' | 'enviar',
 *   limites: { minutosMinimo: number, minutosMaximo: number },
 *   atualizadoEm: string | null,
 * }} PrazoDeAprovacao
 */

const BASE = '/atendimento/configuracao/prazo-aprovacao';

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<PrazoDeAprovacao>}
 */
export function obterPrazoDeAprovacao(authApi, options) {
  return authApi.get(BASE, options);
}

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ prazoMinutos: number | null, acao: string }} entrada
 * @returns {Promise<PrazoDeAprovacao>}
 */
export function salvarPrazoDeAprovacao(authApi, entrada) {
  return authApi.put(BASE, entrada);
}
