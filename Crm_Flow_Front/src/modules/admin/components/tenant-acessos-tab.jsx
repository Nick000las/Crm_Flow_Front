/**
 * @file Aba "Acessos" do tenant no painel (M4): o log de acessos só desta conta, com os mesmos
 * filtros da página global.
 */
import { TabelaDeAcessos } from './tabela-de-acessos';

/** @param {{ adminApi: { get: Function }, tenantId: string }} props */
export function TenantAcessosTab({ adminApi, tenantId }) {
  return <TabelaDeAcessos adminApi={adminApi} tenantId={tenantId} />;
}
