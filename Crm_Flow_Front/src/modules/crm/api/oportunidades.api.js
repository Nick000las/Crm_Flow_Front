/**
 * @file Ganhar, perder e reabrir. Aqui a última gravação vence: com versão antiga grava do
 * mesmo jeito e responde `conflito: true`.
 */
/**
 * Oportunidades da pessoa (M2.5, sem flag). Campo desligado ou oculto para o
 * papel some da resposta, então toda chave comercial é opcional; sem `status`,
 * somem também `categoria`, `ganhaEm` e `perdidaEm`.
 *
 * @typedef {{
 *   id: string,
 *   leadId: string,
 *   pipelineId: string,
 *   origemId: string | null,
 *   titulo: string | null,
 *   status?: string,
 *   categoria?: 'aberto' | 'ganho' | 'perdido',
 *   valor?: number | null,
 *   probabilidadeFechamento?: number | null,
 *   probabilidadeEfetiva?: number,
 *   dataPrevistaFechamento?: string | null,
 *   ganhaEm?: string | null,
 *   perdidaEm?: string | null,
 *   motivoPerda?: string | null,
 *   responsavelId: string | null,
 *   origemReabertaEm: string | null,
 *   origemCodigo?: string | null,
 *   origemDetalhe?: string | null,
 *   arquivadaEm: string | null,
 *   criadaEm: string,
 *   atualizadaEm: string,
 * }} Oportunidade  `probabilidadeFechamento` é a própria (`null` = sem);
 *   `probabilidadeEfetiva` (FC1), a que vale: a própria ou a padrão do status.
 *   As duas somem com o campo Probabilidade oculto ou desligado.
 * @typedef {import('../lib/probabilidade.js').AvisoDaResposta} AvisoDaResposta
 */

const doLead = (leadId) => `/crm/leads/${encodeURIComponent(leadId)}/oportunidades`;
const caminho = (id) => `/crm/oportunidades/${encodeURIComponent(id)}`;

/**
 * Mais nova primeiro; inclui arquivadas, sem a lixeira.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} leadId
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<Oportunidade[]>}
 */
export function listarOportunidades(authApi, leadId, options) {
  return authApi.get(doLead(leadId), options);
}

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} leadId
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<Oportunidade[]>}
 */
export function listarLixeira(authApi, leadId, options) {
  return authApi.get(`${doLead(leadId)}?situacao=lixeira`, options);
}

/**
 * Sem corpo; responde a oportunidade. Arquivada segue na lista, com
 * `arquivadaEm`, e sai do quadro.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} id
 * @param {'arquivar' | 'desarquivar' | 'excluir' | 'restaurar'} acao
 * @returns {Promise<Oportunidade>}
 */
export function acaoDaOportunidade(authApi, id, acao) {
  return authApi.post(`${caminho(id)}/${acao}`);
}

/**
 * Tudo opcional: sem pipeline, o padrão; sem status, o primeiro aberto.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} leadId
 * @param {Record<string, unknown>} corpo
 * @returns {Promise<Oportunidade>}
 */
export function criarOportunidade(authApi, leadId, corpo) {
  return authApi.post(doLead(leadId), corpo);
}

/**
 * Omitir mantém, `null` limpa. `expectedUpdatedAt` antigo = 409, com o estado
 * atual em `error.details.atual`.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} id
 * @param {Record<string, unknown> & { expectedUpdatedAt: string }} corpo
 * @returns {Promise<Oportunidade>}
 */
export function editarOportunidade(authApi, id, corpo) {
  return authApi.put(caminho(id), corpo);
}

/**
 * Ganhar, perder e reabrir. Aqui a última gravação vence: com versão antiga
 * grava do mesmo jeito e responde `conflito: true`. Mudar o status apaga a
 * probabilidade própria (aviso `PROBABILIDADE_REDEFINIDA` em `avisos`, sempre
 * uma lista), a menos que `probabilidadeFechamento` venha junto.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} id
 * @param {{
 *   status: string,
 *   motivoPerda?: string | null,
 *   probabilidadeFechamento?: number | null,
 *   expectedUpdatedAt?: string,
 * }} corpo
 * @returns {Promise<Oportunidade & { conflito: boolean, avisos: AvisoDaResposta[] }>}
 */
export function mudarStatusDaOportunidade(authApi, id, corpo) {
  return authApi.patch(`${caminho(id)}/status`, corpo);
}

/**
 * Leva o negócio para outro funil (S2-015), já na etapa escolhida. Diferente do `PATCH …/status`,
 * versão antiga é `409` (com `error.details.atual`). Funil oculto para o papel é `403`; de outro
 * tenant, `404`; desativado ou o mesmo funil, `400`. Etapa que exige campo é `400`
 * `CAMPOS_OBRIGATORIOS` (o motivo, se for perdida). A resposta traz `pipelineAnteriorId`.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} id
 * @param {{
 *   pipelineId: string,
 *   status: string,
 *   motivoPerda?: string | null,
 *   probabilidadeFechamento?: number | null,
 *   expectedUpdatedAt?: string,
 * }} corpo
 * @returns {Promise<Oportunidade & { pipelineAnteriorId: string, avisos: AvisoDaResposta[] }>}
 */
export function moverParaOutroFunil(authApi, id, corpo) {
  return authApi.post(`${caminho(id)}/mover-funil`, corpo);
}

/**
 * O painel do negócio (S2-013): a oportunidade com `pessoaNome`, `funilNome` e `etapaNome` (some
 * sem o campo Status), a pessoa no formato de `GET /crm/leads/:id`, a próxima tarefa (da pessoa;
 * `null` sem `crm.atividades`) e as últimas entradas do histórico. `historico.vinculado` é
 * `true` quando são só os eventos deste negócio e `false` quando caiu para os da pessoa. Funil
 * oculto para o papel, lixeira e outra empresa são `404`.
 *
 * @typedef {{
 *   oportunidade: Oportunidade & { pessoaNome: string, funilNome: string, etapaNome?: string | null, ultimaInteracaoEm: string | null },
 *   pessoa: import('../types').Lead,
 *   proximaTarefa: { id: string, tipo: string, titulo: string, agendadaPara: string | null, autor: { id: string, nome: string | null } | null } | null,
 *   historico: { vinculado: boolean, itens: import('../lib/historico.js').EventoLead[] },
 * }} PainelDoNegocio
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} id
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<PainelDoNegocio>}
 */
export function buscarPainelDoNegocio(authApi, id, options) {
  return authApi.get(caminho(id), options);
}
