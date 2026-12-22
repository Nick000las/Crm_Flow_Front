/**
 * @file Cliente HTTP do prazo de primeira resposta (S3-C04) e do reencaminhamento sem resposta
 * (S3-C05).
 */

/**
 * @typedef {{
 *   prazoMinutos: number | null, reencaminhar: boolean, maxReencaminhamentos: number,
 *   roteamentoAtivo: boolean,
 * }} ConfigDoSla
 */

const SLA = '/atendimento/sla';

/**
 * DONO e MASTER (só lê).
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<ConfigDoSla>}
 */
export function obterSla(authApi, options) {
  return authApi.get(SLA, options);
}

/**
 * Só o DONO; `prazoMinutos: null` desliga.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {Omit<ConfigDoSla, 'roteamentoAtivo'>} corpo
 * @returns {Promise<ConfigDoSla>}
 */
export function definirSla(authApi, corpo) {
  return authApi.put(SLA, corpo);
}
