/**
 * @file Situação da empresa de um cliente das assinaturas; sem empresa, ela foi apagada de vez.
 */
import { Badge } from '@/components/ui/badge';
import { getTenantStatusLabel, getTenantStatusTone } from '@/modules/admin/lib/tenant-status';

/** @param {{ empresa: { status: string } | null }} props */
export function SeloDaEmpresa({ empresa }) {
  return empresa ? (
    <Badge className={getTenantStatusTone(empresa.status)} variant="outline">
      {getTenantStatusLabel(empresa.status)}
    </Badge>
  ) : (
    <Badge variant="outline">Empresa excluída</Badge>
  );
}
