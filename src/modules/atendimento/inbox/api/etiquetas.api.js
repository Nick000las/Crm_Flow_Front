/**
 * @file Cliente HTTP das etiquetas de conversa (S2-A07, INB-20): o catálogo da empresa
 * (`/atendimento/etiquetas`) e o vínculo com a conversa. Etiqueta de conversa não é tag da pessoa.
 */
/**
 * @typedef {{ id: string, nome: string, cor: string, ativa: boolean }} EtiquetaDaConversa
 *
 * @typedef {EtiquetaDaConversa & { conversas: number }} EtiquetaDoCatalogo  `conversas`: as
 *   conversas abertas com a etiqueta entre as que o leitor vê
 *
 * @typedef {{ itens: EtiquetaDoCatalogo[], limite: number }} CatalogoDeEtiquetas
 */

const BASE = '/atendimento/etiquetas';

/** @param {string} conversaId @param {string} etiquetaId */
const vinculo = (conversaId, etiquetaId) =>
  `/atendimento/conversas/${encodeURIComponent(conversaId)}/etiquetas/${encodeURIComponent(etiquetaId)}`;

/**
 * O catálogo por nome. A gestão pede as desativadas; o combobox e o filtro, só as ativas.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ incluirDesativadas?: boolean }} [filtro]
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<CatalogoDeEtiquetas>}
 */
export function listarEtiquetas(authApi, { incluirDesativadas = false } = {}, options) {
  return authApi.get(incluirDesativadas ? `${BASE}?incluirDesativadas=true` : BASE, options);
}

/**
 * Só o DONO. 201. 409 em `fields.nome` (já existe); 400 em `fields.nome` (catálogo cheio).
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ nome: string, cor: string }} corpo
 * @returns {Promise<EtiquetaDaConversa>}
 */
export function criarEtiqueta(authApi, corpo) {
  return authApi.post(BASE, corpo);
}

/**
 * Só o DONO: renomear, trocar a cor, desativar ou reativar.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} etiquetaId
 * @param {{ nome?: string, cor?: string, ativa?: boolean }} parcial
 * @returns {Promise<EtiquetaDaConversa>}
 */
export function editarEtiqueta(authApi, etiquetaId, parcial) {
  return authApi.patch(`${BASE}/${encodeURIComponent(etiquetaId)}`, parcial);
}

/**
 * DONO e OPERADOR. Idempotente: `alterou: false` se já estava. 409 se a etiqueta está desativada
 * ou a conversa já tem o máximo.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} conversaId
 * @param {string} etiquetaId
 * @returns {Promise<{ conversaId: string, etiquetaId: string, alterou: boolean }>}
 */
export function etiquetarConversa(authApi, conversaId, etiquetaId) {
  return authApi.put(vinculo(conversaId, etiquetaId), {});
}

/**
 * DONO e OPERADOR. Idempotente.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} conversaId
 * @param {string} etiquetaId
 * @returns {Promise<{ conversaId: string, etiquetaId: string, alterou: boolean }>}
 */
export function tirarEtiquetaDaConversa(authApi, conversaId, etiquetaId) {
  return authApi.delete(vinculo(conversaId, etiquetaId));
}
