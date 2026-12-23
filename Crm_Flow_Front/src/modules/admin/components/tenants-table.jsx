/**
 * @file Renderiza tenants table, na área de administração, expondo os estados e eventos
 * necessários à interface.
 */
import { Building2, Search } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

import { ModulePlaceholder } from '@/components/module-placeholder';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

import { rotuloDoModulo } from '../lib/modulos';
import { TenantStatusBadge } from './tenant-status-badge';

export function TenantsTable({ tenants, acaoVazio, filtrado = false, onLimparFiltros }) {
  const navigate = useNavigate();

  if (tenants.length === 0) {
    if (filtrado) {
      return (
        <ModulePlaceholder
          icon={Search}
          title="Nenhuma empresa encontrada"
          description="Nenhuma empresa corresponde aos filtros aplicados."
        >
          {onLimparFiltros && (
            <Button onClick={onLimparFiltros} type="button" variant="outline">
              Limpar filtros
            </Button>
          )}
        </ModulePlaceholder>
      );
    }

    return (
      <ModulePlaceholder
        icon={Building2}
        title="Nenhuma empresa cadastrada"
        description="Crie a primeira empresa para começar."
      >
        {acaoVazio}
      </ModulePlaceholder>
    );
  }

  return (
    <div className="theme-data-table overflow-x-auto rounded-xl border border-border">
      <Table className="block md:table">
        <TableHeader className="hidden md:table-header-group">
          <TableRow>
            <TableHead scope="col">Nome</TableHead>
            <TableHead scope="col">Subdomínio</TableHead>
            <TableHead scope="col">Módulos</TableHead>
            <TableHead scope="col">Status</TableHead>
          </TableRow>
        </TableHeader>

        <TableBody className="block md:table-row-group">
          {tenants.map((tenant) => (
            <TableRow
              className="grid grid-cols-1 cursor-pointer py-2 hover:bg-muted/40 md:table-row md:py-0"
              data-interactive="true"
              key={tenant.id}
              onClick={(event) => {
                if (event.target instanceof Element && event.target.closest('a, button')) {
                  return;
                }

                navigate(`/admin/tenants/${tenant.id}`);
              }}
            >
              <TableCell className="block font-medium whitespace-normal wrap-anywhere md:table-cell">
                <Link
                  className="underline-offset-4 outline-none hover:underline focus-visible:underline"
                  to={`/admin/tenants/${tenant.id}`}
                >
                  {tenant.nome}
                </Link>
              </TableCell>
              <TableCell className="block py-1 whitespace-normal wrap-anywhere text-muted-foreground md:table-cell md:py-3">
                {tenant.subdomain}
              </TableCell>
              <TableCell className="block py-1 whitespace-normal text-muted-foreground md:table-cell md:py-3">
                {formatarModulos(tenant.modulosContratados)}
              </TableCell>
              <TableCell className="block py-1 md:table-cell md:py-3">
                <TenantStatusBadge status={tenant.status} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function formatarModulos(modulos) {
  if (!Array.isArray(modulos) || modulos.length === 0) {
    return '—';
  }

  return modulos.map(rotuloDoModulo).join(', ');
}
