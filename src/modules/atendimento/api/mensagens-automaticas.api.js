/**
 * @file Cliente HTTP das mensagens automáticas do bot
 * (`/atendimento/configuracao/mensagens-automaticas`): boas-vindas, fora do horário e inatividade.
 */

/**
 * S1-C09. Só DONO com a flag `atendimento.ia`. Texto vazio = desligado.
 *
 * @typedef {{
 *   boasVindas: string,
 *   foraDoHorario: string,
 *   inatividade: string,
 *   inatividadeHoras: number | null,
 * }} MensagensAutomaticas
 * @typedef {MensagensAutomaticas & {
 *   limites: { texto: number, horasMinimo: number, horasMaximo: number },
 * }} MensagensAutomaticasLidas
 */

const BASE = '/atendimento/configuracao/mensagens-automaticas';

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<MensagensAutomaticasLidas>}
 */
export function obterMensagensAutomaticas(authApi, options) {
  return authApi.get(BASE, options);
}

/**
 * Substitui os três textos e as horas.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {MensagensAutomaticas} mensagens
 * @returns {Promise<MensagensAutomaticasLidas>}
 */
export function salvarMensagensAutomaticas(authApi, mensagens) {
  return authApi.put(BASE, mensagens);
}
