/**
 * @file `GET /admin/tenants/:id/onboarding`: o guia de configuração completo da conta, no formato
 * de `GET /onboarding`, para a aba só de leitura do painel.
 */
import { useAdminRecurso } from './use-admin-lista';

/** @param {{ get: Function }} adminApi @param {string} tenantId */
export function useOnboardingAdmin(adminApi, tenantId) {
  return useAdminRecurso(adminApi, `/admin/tenants/${encodeURIComponent(tenantId)}/onboarding`);
}
