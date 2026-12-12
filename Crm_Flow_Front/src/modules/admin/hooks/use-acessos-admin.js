/**
 * @file Log de acessos do MASTER: `GET /admin/acessos` (global) ou `/admin/tenants/:id/acessos`,
 * com a query montada pelos filtros da tela.
 */
import { queryDosAcessos } from '../lib/acessos';
import { useAdminRecurso } from './use-admin-lista';

/**
 * @param {{ get: Function }} adminApi
 * @param {{ tenantId?: string | null, filtros: object }} options `tenantId` = aba do tenant
 */
export function useAcessosAdmin(adminApi, { tenantId = null, filtros }) {
  const base = tenantId
    ? `/admin/tenants/${encodeURIComponent(tenantId)}/acessos`
    : '/admin/acessos';

  return useAdminRecurso(adminApi, `${base}?${queryDosAcessos(filtros)}`);
}
