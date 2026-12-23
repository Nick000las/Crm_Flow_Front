/**
 * @file Cliente HTTP da base de conhecimento do bot (`/atendimento/conhecimento`): FAQ e dados fixos.
 */
/**
 * Base de conhecimento (S1-C06, BC-01 e BC-11). Só DONO com a flag `atendimento.ia`.
 *
 * @typedef {{ id: string, pergunta: string, resposta: string, ativo: boolean }} ItemDaFaq
 * @typedef {{ id: string, rotulo: string, valor: string }} DadoFixo
 * @typedef {{
 *   FAQ_ITENS: number, FAQ_PERGUNTA: number, FAQ_RESPOSTA: number,
 *   DADOS_FIXOS_ITENS: number, DADOS_FIXOS_ROTULO: number, DADOS_FIXOS_VALOR: number,
 * }} LimitesDaBase
 * @typedef {{ faq: ItemDaFaq[], dadosFixos: DadoFixo[], limites: LimitesDaBase }} BaseDeConhecimento
 */

const BASE = '/atendimento/conhecimento';

/** Segmento da URL de cada tipo de item. */
export const TIPOS_DA_BASE = Object.freeze({ FAQ: 'faq', DADOS_FIXOS: 'dados-fixos' });

/**
 * FAQ (com inativas), dados fixos e limites.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<BaseDeConhecimento>}
 */
export function obterBase(authApi, options) {
  return authApi.get(BASE, options);
}

/**
 * 201. 400 com o campo quando passa dos limites.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} tipo `TIPOS_DA_BASE`
 * @param {Record<string, unknown>} corpo
 */
export function criarItemDaBase(authApi, tipo, corpo) {
  return authApi.post(`${BASE}/${tipo}`, corpo);
}

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} tipo
 * @param {string} id
 * @param {Record<string, unknown>} corpo
 */
export function editarItemDaBase(authApi, tipo, id, corpo) {
  return authApi.put(`${BASE}/${tipo}/${encodeURIComponent(id)}`, corpo);
}

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} tipo
 * @param {string} id
 */
export function excluirItemDaBase(authApi, tipo, id) {
  return authApi.delete(`${BASE}/${tipo}/${encodeURIComponent(id)}`);
}
