/**
 * @file Cliente HTTP do expurgo das conversas antigas (S3-F03, `/atendimento/expurgo`).
 */

/**
 * @typedef {{ mesesConversa: number, mesesMidia: number }} Prazos
 * @typedef {Prazos & {
 *   ligado: boolean, simulacao: (Prazos & { em: string }) | null,
 *   limites: { minimo: number, maximo: number },
 * }} ConfigDoExpurgo
 * @typedef {{
 *   conversas: number, mensagens: number, midias: number, contatos: number,
 *   maisAntigaEm: string | null,
 * }} Simulacao
 * @typedef {Prazos & {
 *   id: string, conversas: number, mensagens: number, midias: number, contatos: number,
 *   erroCodigo: string | null, iniciadaEm: string, concluidaEm: string,
 * }} Execucao
 * @typedef {import('@/hooks/create-auth-session').AuthApi} AuthApi
 */

const BASE = '/atendimento/expurgo';

/**
 * DONO e MASTER (só lê).
 *
 * @param {AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<ConfigDoExpurgo>}
 */
export function obterExpurgo(authApi, options) {
  return authApi.get(BASE, options);
}

/**
 * Só o DONO. 409 ao ligar ou encurtar sem ter simulado os mesmos prazos.
 *
 * @param {AuthApi} authApi
 * @param {Prazos & { ligado: boolean }} corpo
 * @returns {Promise<ConfigDoExpurgo>}
 */
export function definirExpurgo(authApi, corpo) {
  return authApi.put(BASE, corpo);
}

/**
 * Só o DONO. Conta o que seria limpo; não muda nada nas conversas.
 *
 * @param {AuthApi} authApi
 * @param {Prazos} prazos
 * @returns {Promise<Simulacao>}
 */
export function simularExpurgo(authApi, prazos) {
  return authApi.post(`${BASE}/simular`, prazos);
}

/**
 * As últimas 30 rodadas, da mais nova para a mais antiga.
 *
 * @param {AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<{ itens: Execucao[] }>}
 */
export function listarExecucoesDoExpurgo(authApi, options) {
  return authApi.get(`${BASE}/execucoes`, options);
}
