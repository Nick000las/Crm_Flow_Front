/**
 * @file Export síncrono: o back gera o arquivo no request (até 10 mil linhas). Pessoas,
 * oportunidades e tarefas (M5), as colunas que este usuário pode exportar, a permissão por
 * OPERADOR e o registro das exportações.
 */

/**
 * Export de pessoas. Com `crm.massa`: `formato: 'csv'` e as colunas
 * `usuarioResponsavelId`/`createdAt`.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ colunas: string[], filtro?: object, formato?: 'xlsx' | 'csv' }} pedido `colunas` na ordem desejada
 * @returns {Promise<{ blob: Blob, filename: string | null }>}
 */
export function exportarLeads(authApi, pedido) {
  return authApi.download('/crm/export', pedido);
}

/** @param {import('@/hooks/create-auth-session').AuthApi} authApi @param {object} pedido */
export function exportarOportunidades(authApi, pedido) {
  return authApi.download('/crm/export/oportunidades', pedido);
}

/** @param {import('@/hooks/create-auth-session').AuthApi} authApi @param {object} pedido */
export function exportarTarefas(authApi, pedido) {
  return authApi.download('/crm/export/tarefas', pedido);
}

/**
 * Só as colunas que este usuário pode exportar, na ordem padrão.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {'oportunidades' | 'tarefas'} tipo
 * @returns {Promise<{ chave: string, label: string }[]>}
 */
export function listarColunasDeExportacao(authApi, tipo, options) {
  return authApi.get(`/crm/export/colunas?tipo=${encodeURIComponent(tipo)}`, options);
}

/** @returns {Promise<{ podeExportar: boolean }>} qualquer papel */
export function lerPermissaoDeExportar(authApi, options) {
  return authApi.get('/crm/export/permissao', options);
}

/**
 * DONO: os OPERADORES ativos.
 *
 * @returns {Promise<{ usuarioId: string, nome: string, email: string, podeExportar: boolean,
 *   concedidoEm: string | null, concedidoPor: string | null }[]>}
 */
export function listarPermissoesDeExportar(authApi, options) {
  return authApi.get('/crm/export/permissoes', options);
}

/** DONO. 404 se o usuário não for OPERADOR ativo (revogar funciona mesmo desativado). */
export function definirPermissaoDeExportar(authApi, usuarioId, podeExportar) {
  return authApi.put(`/crm/export/permissoes/${encodeURIComponent(usuarioId)}`, { podeExportar });
}

/** Tipos de atividade para o filtro de tarefas (vale na janela de cancelamento). */
export function listarTiposDeAtividade(authApi, options) {
  return authApi.get('/crm/atividades/tipos', options);
}
