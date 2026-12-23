/**
 * @file Logo da marca no PDF do orçamento (`/crm/configuracoes/marca`). Só o DONO lê e grava.
 */

const BASE = '/crm/configuracoes/marca';

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<{ logo: string | null }>}
 */
export function obterMarca(authApi, options) {
  return authApi.get(BASE, options);
}

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} logo  data URI PNG ou JPEG
 * @returns {Promise<{ logo: string }>}
 */
export function salvarLogoDaMarca(authApi, logo) {
  return authApi.put(`${BASE}/logo`, { logo });
}

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @returns {Promise<{ logo: null }>}
 */
export function removerLogoDaMarca(authApi) {
  return authApi.delete(`${BASE}/logo`);
}
