/**
 * @file Cliente HTTP dos gatilhos de etapa (`/atendimento/configuracao/gatilhos-de-etapa`):
 * "parar o bot ao entrar" e "rotina preferida" por etapa de cada funil (S2-A09).
 */

/**
 * @typedef {{
 *   chave: string,
 *   nome: string,
 *   categoria: 'aberto' | 'ganho' | 'perdido',
 *   pararBot: boolean,
 *   rotinaId: string | null,
 *   rotinaIndisponivel: boolean,
 * }} EtapaDoGatilho
 *
 * @typedef {{ id: string, nome: string, tipo: string, etapas: EtapaDoGatilho[] }} FunilDoGatilho
 *
 * @typedef {{
 *   funis: FunilDoGatilho[],
 *   rotinas: { id: string, titulo: string }[],
 *   ignorados: number,
 *   versao: number,
 *   atualizadoEm: string | null,
 *   atualizadoPor: string | null,
 * }} GatilhosDeEtapa
 *
 * @typedef {{
 *   pipelineId: string,
 *   etapa: string,
 *   pararBot: boolean,
 *   rotinaId: string | null,
 * }} GatilhoParaGravar
 */

const BASE = '/atendimento/configuracao/gatilhos-de-etapa';

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<GatilhosDeEtapa>}
 */
export function obterGatilhosDeEtapa(authApi, options) {
  return authApi.get(BASE, options);
}

/**
 * Substitui a lista inteira. `versaoAtual` é a versão lida (o back responde 409 se mudou).
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ etapas: GatilhoParaGravar[], versaoAtual?: number }} entrada
 * @returns {Promise<GatilhosDeEtapa>}
 */
export function salvarGatilhosDeEtapa(authApi, entrada) {
  return authApi.put(BASE, entrada);
}

/** @returns {Promise<{ rascunho: object | null }>} */
export function obterRascunhoDosGatilhos(authApi, options) {
  return authApi.get(`${BASE}/rascunho`, options);
}

/**
 * `corpo`: `{ etapas, revisao, versaoLida }` (revisão 0 cria, sobre a versão lida).
 *
 * @returns {Promise<{ rascunho: object }>}
 */
export function salvarRascunhoDosGatilhos(authApi, corpo) {
  return authApi.put(`${BASE}/rascunho`, corpo);
}

export function descartarRascunhoDosGatilhos(authApi) {
  return authApi.delete(`${BASE}/rascunho`);
}

/** `corpo`: `{ revisao, confirmarAvisos }`. */
export function publicarGatilhos(authApi, corpo) {
  return authApi.post(`${BASE}/publicar`, corpo);
}
