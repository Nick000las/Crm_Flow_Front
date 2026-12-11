/**
 * @file `GET /admin/tenants/:id/alteracoes` — histórico de status e origem da cobrança, do
 * mais novo ao mais antigo.
 */
import { useAdminLista } from './use-admin-lista';

/** @param {{ get: Function }} adminApi @param {string} tenantId */
export function useAlteracoes(adminApi, tenantId) {
  return useAdminLista(adminApi, `/admin/tenants/${encodeURIComponent(tenantId)}/alteracoes`);
}
