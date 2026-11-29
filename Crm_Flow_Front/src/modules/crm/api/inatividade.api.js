/**
 * @file Só DONO/MASTER. Parcial: status não enviado fica como está; `null` desliga. Status
 * fechado com dias dá 400 em `fields["status.<key>"]`.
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

/**
 * Só DONO/MASTER. Parcial: status não enviado fica como está; `null`
 * desliga. Status fechado com dias dá 400 em `fields["status.<key>"]`.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string | null} pipelineId
 * @param {Record<string, number | null>} status
 * @returns {Promise<import('../lib/inatividade.js').StatusInatividade[]>} a lista atualizada
 */
export function salvarInatividade(authApi, pipelineId, status) {
  return authApi.put(rota(pipelineId), { status });
}
