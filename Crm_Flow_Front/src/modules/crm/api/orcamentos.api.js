/**
 * @file Orçamentos do negócio (S2-D02, flag `crm.orcamentos`): listar, obter, criar, editar,
 * mudar a situação, nova versão, excluir e histórico.
 */
/**
 * Orçamentos de uma oportunidade. Valores em centavos inteiros e percentuais em número; o total
 * salvo vem sempre do back. Escrita com `versao` (409 `versao_desatualizada` traz
 * `details.atual`). Desligada: 403 `FEATURE_NOT_ENABLED`.
 *
 * @typedef {import('../lib/orcamento.js').Orcamento} Orcamento
 * @typedef {import('../lib/orcamento.js').RespostaOrcamentos} RespostaOrcamentos
 * @typedef {{ signal?: AbortSignal }} Opcoes
 */

const doNegocio = (oportunidadeId) =>
  `/crm/oportunidades/${encodeURIComponent(oportunidadeId)}/orcamentos`;
const doOrcamento = (oportunidadeId, orcamentoId) =>
  `${doNegocio(oportunidadeId)}/${encodeURIComponent(orcamentoId)}`;

/**
 * Mais novo primeiro, com o teto, os limites e a validade padrão.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} oportunidadeId
 * @param {Opcoes} [options]
 * @returns {Promise<RespostaOrcamentos>}
 */
export function listarOrcamentos(authApi, oportunidadeId, options) {
  return authApi.get(doNegocio(oportunidadeId), options);
}

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} oportunidadeId
 * @param {string} orcamentoId
 * @param {Opcoes} [options]
 * @returns {Promise<Orcamento>}
 */
export function obterOrcamento(authApi, oportunidadeId, orcamentoId, options) {
  return authApi.get(doOrcamento(oportunidadeId, orcamentoId), options);
}

/**
 * Nasce rascunho.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} oportunidadeId
 * @param {object} corpo `corpoDoOrcamento(...)`
 * @returns {Promise<Orcamento>}
 */
export function criarOrcamento(authApi, oportunidadeId, corpo) {
  return authApi.post(doNegocio(oportunidadeId), corpo);
}

/**
 * Só rascunho; o corpo leva `versao`.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} oportunidadeId
 * @param {string} orcamentoId
 * @param {object} corpo `corpoDoOrcamento(..., { versao })`
 * @returns {Promise<Orcamento>}
 */
export function editarOrcamento(authApi, oportunidadeId, orcamentoId, corpo) {
  return authApi.put(doOrcamento(oportunidadeId, orcamentoId), corpo);
}

/**
 * rascunho → enviado; enviado → aceito | recusado.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} oportunidadeId
 * @param {string} orcamentoId
 * @param {{ situacao: 'enviado' | 'aceito' | 'recusado', versao: number, excederTeto?: boolean }} corpo
 * @returns {Promise<Orcamento>}
 */
export function mudarSituacaoDoOrcamento(authApi, oportunidadeId, orcamentoId, corpo) {
  return authApi.post(`${doOrcamento(oportunidadeId, orcamentoId)}/situacao`, corpo);
}

/**
 * Rascunho novo (número seguinte) com os itens e descontos do original.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} oportunidadeId
 * @param {string} orcamentoId
 * @returns {Promise<Orcamento>}
 */
export function criarNovaVersaoDoOrcamento(authApi, oportunidadeId, orcamentoId) {
  return authApi.post(`${doOrcamento(oportunidadeId, orcamentoId)}/nova-versao`, {});
}

/**
 * Só rascunho.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} oportunidadeId
 * @param {string} orcamentoId
 * @returns {Promise<{ removido: boolean }>}
 */
export function excluirOrcamento(authApi, oportunidadeId, orcamentoId) {
  return authApi.delete(doOrcamento(oportunidadeId, orcamentoId));
}

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} oportunidadeId
 * @param {string} orcamentoId
 * @param {Opcoes} [options]
 * @returns {Promise<{ itens: { id: string, acao: string, por: { id: string, nome: string } | null, em: string, antes: object | null, depois: object | null }[] }>}
 */
export function historicoDoOrcamento(authApi, oportunidadeId, orcamentoId, options) {
  return authApi.get(`${doOrcamento(oportunidadeId, orcamentoId)}/historico`, options);
}

/**
 * O PDF do orçamento salvo (S2-D03, tema do tenant), pelo cliente autenticado: o corpo vem como
 * `Blob` e nunca por link com token. Gerado sob demanda no back (até 10 s para 50 itens).
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} oportunidadeId
 * @param {string} orcamentoId
 * @param {Opcoes} [options]
 * @returns {Promise<{ blob: Blob, filename: string | null }>}
 */
export function baixarPdfDoOrcamento(authApi, oportunidadeId, orcamentoId, options) {
  return authApi.get(`${doOrcamento(oportunidadeId, orcamentoId)}/pdf`, {
    ...options,
    responseType: 'blob',
  });
}
