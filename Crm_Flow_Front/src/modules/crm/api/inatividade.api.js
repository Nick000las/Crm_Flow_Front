/**
 * @file Leitura de `GET /crm/configuracoes/inatividade` (dias por etapa de um funil). O `PUT` da
 * mesma rota continua no back com o contrato antigo, mas o front grava os dias só pelo editor de
 * funil (`PUT …/pipelines/:id/status/:opcaoId`, S2-010).
 */
/**
 * Lead esfriando (`crm.inatividade`): dias sem interação até o lead esfriar,
 * por status de um pipeline (B3). Sem `pipelineId`, vale o pipeline padrão.
 * Pipeline inexistente dá 404; id que não é UUID, 400.
 */

const INATIVIDADE = '/crm/configuracoes/inatividade';

/** @param {string | null | undefined} pipelineId */
const rota = (pipelineId) =>
  pipelineId ? `${INATIVIDADE}?pipelineId=${encodeURIComponent(pipelineId)}` : INATIVIDADE;

/**
 * Qualquer papel lê. Um item por status, na ordem da lista.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string | null} pipelineId
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<import('../lib/inatividade.js').StatusInatividade[]>}
 */
export function obterInatividade(authApi, pipelineId, options) {
  return authApi.get(rota(pipelineId), options);
}
