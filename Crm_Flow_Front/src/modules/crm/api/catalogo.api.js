/**
 * @file Catálogo de produtos e serviços (`/crm/catalogo`).
 */
/**
 * Configurações › Catálogo (flag `crm.catalogo`). Leitura para qualquer papel; escrita só
 * DONO/MASTER. Nome repetido = 409 (`RESOURCE_CONFLICT`, campo `nome`).
 */

const BASE = '/crm/catalogo';

/**
 * Ativos e inativos (sem o filtro `ativo`), por nome.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<import('../lib/catalogo.js').RespostaCatalogo>}
 */
export function listarCatalogo(authApi, options) {
  return authApi.get(BASE, options);
}

/**
 * Só os ativos, filtrados por `busca` (nome); usado ao montar um orçamento.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} busca
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<import('../lib/catalogo.js').RespostaCatalogo>}
 */
export function buscarItensAtivos(authApi, busca, options) {
  const query = new URLSearchParams({ ativo: 'true' });

  if (busca.trim()) {
    query.set('busca', busca.trim());
  }

  return authApi.get(`${BASE}?${query}`, options);
}

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {import('../lib/catalogo.js').CorpoItem} corpo
 * @returns {Promise<import('../lib/catalogo.js').ItemDoCatalogo>}
 */
export function criarItem(authApi, corpo) {
  return authApi.post(BASE, corpo);
}

/**
 * `PATCH` parcial; `preco: null` volta para "sob consulta".
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} id
 * @param {Partial<import('../lib/catalogo.js').CorpoItem> & { ativo?: boolean }} parcial
 * @returns {Promise<import('../lib/catalogo.js').ItemDoCatalogo>}
 */
export function atualizarItem(authApi, id, parcial) {
  return authApi.patch(`${BASE}/${encodeURIComponent(id)}`, parcial);
}

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} id
 */
export function excluirItem(authApi, id) {
  return authApi.delete(`${BASE}/${encodeURIComponent(id)}`);
}
