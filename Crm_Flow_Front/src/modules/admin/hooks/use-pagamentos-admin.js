/**
 * @file `GET /admin/tenants/:id/pagamentos` — pagamentos do tenant no formato do admin, do
 * vencimento mais recente ao mais antigo.
 */
import { useAdminLista } from './use-admin-lista';

/** @param {{ get: Function }} adminApi @param {string} tenantId */
export function usePagamentosAdmin(adminApi, tenantId) {
  return useAdminLista(adminApi, `/admin/tenants/${encodeURIComponent(tenantId)}/pagamentos`);
}
