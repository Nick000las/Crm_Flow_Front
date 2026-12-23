/**
 * @file Cliente HTTP do custo mensal do atendimento (`GET /atendimento/custos`) e do valor por
 * mensagem da Meta, que o dono informa pela configuração do tenant.
 */

/**
 * @typedef {import('../lib/custos.js').CustosMensais} CustosMensais
 */

export const CHAVE_DOS_CUSTOS_DA_META = 'atendimento.custos.meta';

/**
 * Últimos meses (padrão 12), do atual para trás. Só DONO e MASTER.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {number} meses
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<CustosMensais>}
 */
export function obterCustos(authApi, meses, options) {
  return authApi.get(`/atendimento/custos?meses=${encodeURIComponent(meses)}`, options);
}

/**
 * Grava o valor por mensagem (reais, até 4 casas, ou `null`) de cada categoria. Só DONO.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ marketing: number | null, utility: number | null, authentication: number | null }} valores
 */
export function salvarValoresDaMeta(authApi, valores) {
  return authApi.put(`/configuracoes/${CHAVE_DOS_CUSTOS_DA_META}`, {
    valor: { moeda: 'BRL', valoresPorMensagem: valores },
  });
}
