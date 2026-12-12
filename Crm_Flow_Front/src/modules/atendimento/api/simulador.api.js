/**
 * @file Cliente HTTP do simulador de conversa (`POST /atendimento/simulador`, S1-G06) e da leitura
 * do catálogo ativo que o teste envia junto.
 */
import { LIMITES_DO_SIMULADOR } from '../lib/simulador.js';

/**
 * Resposta de uma rodada de teste (DONO e MASTER, flag `atendimento.ia`). Não traz custo nem uso:
 * o gasto aparece só no uso do mês (`/atendimento/uso-ia`).
 *
 * @typedef {{
 *   resultado: string,
 *   decisao: 'responder' | 'perguntar' | 'transbordar' | null,
 *   motivo: string | null,
 *   entrega: 'envio' | 'rascunho' | 'nenhuma' | null,
 *   resposta: string | null,
 *   envioSimulado: { tipo: string, texto: string } | null,
 *   motivoSemIA: string | null,
 *   vendas?: { dados?: { gravaria?: object, paraRevisar?: unknown[] }, leadQuente?: object } | null,
 *   ferramentas?: { nome: string, situacao: string }[],
 *   fonte?: object,
 * }} RodadaSimulada  `fonte`: "por que o bot respondeu isso" (S2-AJ06): formato da fonte do C04 mais
 *   `precedencia` e `travaComercial`; a rodada de teste não é gravada
 */

/**
 * Uma rodada: o servidor não guarda a conversa, então vai o histórico inteiro. 429 com
 * `Retry-After` (10 por minuto e 200 por dia, por empresa).
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {ReturnType<typeof import('../lib/simulador.js').corpoDaSimulacao>} corpo
 * @returns {Promise<RodadaSimulada>}
 */
export function simularRodada(authApi, corpo) {
  return authApi.post('/atendimento/simulador', corpo);
}

/**
 * Itens **ativos** do catálogo (flag `crm.catalogo`), no limite que o simulador aceita.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<import('../../crm/lib/catalogo.js').RespostaCatalogo>}
 */
export function listarCatalogoDoSimulador(authApi, options) {
  return authApi.get(`/crm/catalogo?ativo=true&limite=${LIMITES_DO_SIMULADOR.ITENS}`, options);
}
