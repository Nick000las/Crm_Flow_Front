/**
 * @file Cliente HTTP das políticas do bot (`/atendimento/configuracao/politicas`): fechamento de
 * turno e regra geográfica. Leitura e gravação só para DONO, com a flag `atendimento.ia`.
 */

/**
 * @typedef {{
 *   fechamento: { conduzirProximoPasso: boolean },
 *   geografia: { ligada: boolean, convitePresencial: boolean, cidades: string[] },
 * }} ValorDasPoliticas
 * @typedef {{
 *   politicas: ValorDasPoliticas,
 *   fonte: 'tenant' | 'padrao',
 *   segmento: string,
 *   versao: number,
 *   atualizadoEm: string | null,
 *   atualizadoPor: string | null,
 *   previa: string[],
 *   limites: { cidades: number },
 * }} PoliticasDoBot
 */

const BASE = '/atendimento/configuracao/politicas';

/**
 * As políticas que valem para a empresa, com a origem, o autor e a prévia do que o bot recebe.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<PoliticasDoBot>}
 */
export function obterPoliticas(authApi, options) {
  return authApi.get(BASE, options);
}

/**
 * Grava as duas políticas (só DONO). A resposta é o GET inteiro, já com a versão nova.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {ValorDasPoliticas} politicas
 * @returns {Promise<PoliticasDoBot>}
 */
export function definirPoliticas(authApi, politicas) {
  return authApi.put(BASE, politicas);
}
