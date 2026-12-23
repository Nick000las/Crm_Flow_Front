/**
 * @file Cliente HTTP de uso mensal de IA do tenant (`GET /atendimento/uso-ia`).
 */
/**
 * Uso de IA do mês (B7). Só DONO/MASTER com a flag `atendimento.ia`.
 *
 * @typedef {import('../lib/uso-ia.js').UsoIa} UsoIa
 */

/**
 * Sem `mes`, o back usa o mês atual; `mes` inválido dá 400.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string | null | undefined} mes `AAAA-MM`
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<UsoIa>}
 */
export function obterUsoIa(authApi, mes, options) {
  const caminho = mes
    ? `/atendimento/uso-ia?mes=${encodeURIComponent(mes)}`
    : '/atendimento/uso-ia';

  return authApi.get(caminho, options);
}
