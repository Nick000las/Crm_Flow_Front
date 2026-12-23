/**
 * @file Cliente HTTP do resumo da pessoa para o painel da conversa (S2-E03): UMA chamada que
 * troca quatro (oportunidades abertas, funil, etapa e o orçamento mais recente). A rota é do CRM;
 * os demais blocos do painel vêm da conversa e da agenda, cada um com a própria chamada.
 */
/**
 * @typedef {{
 *   id: string,
 *   numero: number,
 *   situacao: 'rascunho' | 'enviado' | 'aceito' | 'recusado' | 'expirado',
 *   validade: string,
 *   totalCentavos: number,
 *   moeda: string,
 * }} OrcamentoDoResumo
 *
 * @typedef {{
 *   id: string,
 *   funilId: string,
 *   funilNome: string,
 *   etapaId: string | null,
 *   etapaNome: string | null,
 *   valor: number | null,
 *   moeda: string,
 *   orcamento: OrcamentoDoResumo | null,
 * }} OportunidadeDoResumo  `etapaId` e `etapaNome` ficam `null` se o papel não vê a etapa
 *
 * @typedef {{
 *   pessoaId: string,
 *   total: number,
 *   comOrcamentos: boolean,
 *   oportunidades: OportunidadeDoResumo[],
 * }} ResumoDaPessoa  `total`: quantas abertas existem (a lista vem com até 10)
 */

/**
 * Pessoa oculta ao papel, na lixeira ou de outro tenant: 404.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} pessoaId
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<ResumoDaPessoa>}
 */
export function obterResumoDaPessoa(authApi, pessoaId, options) {
  return authApi.get(`/crm/leads/${encodeURIComponent(pessoaId)}/resumo-para-conversa`, options);
}
