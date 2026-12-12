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
import { descreverConclusao } from '@/lib/onboarding';

import { rotuloDoModulo } from '../lib/modulos';
import { TenantStatusBadge } from './tenant-status-badge';

export function TenantsTable({ tenants, acaoVazio, filtrado = false, onLimparFiltros }) {
  const navigate = useNavigate();

  if (tenants.length === 0) {
    if (filtrado) {
      return (
        <ModulePlaceholder
          icon={Search}
          title="Nenhum tenant encontrado"
          description="Nenhum tenant corresponde aos filtros aplicados."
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
        title="Nenhum tenant cadastrado"
        description="Crie o primeiro tenant para começar."
      >
        {acaoVazio}
      </ModulePlaceholder>
    );
  }

  return (
    <div className="theme-data-table overflow-x-auto rounded-xl border border-border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead scope="col">Nome</TableHead>
            <TableHead scope="col">Subdomínio</TableHead>
            <TableHead scope="col">Módulos</TableHead>
            <TableHead scope="col">Status</TableHead>
            <TableHead scope="col">Guia</TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {tenants.map((tenant) => (
            <TableRow
              className="cursor-pointer hover:bg-muted/40"
              data-interactive="true"
              key={tenant.id}
              onClick={(event) => {
                if (event.target instanceof Element && event.target.closest('a, button')) {
                  return;
                }

                navigate(`/admin/tenants/${tenant.id}`);
              }}
            >
              <TableCell className="font-medium">
                <Link
                  className="underline-offset-4 outline-none hover:underline focus-visible:underline"
                  to={`/admin/tenants/${tenant.id}`}
                >
                  {tenant.nome}
                </Link>
              </TableCell>
              <TableCell className="text-muted-foreground">{tenant.subdomain}</TableCell>
              <TableCell className="text-muted-foreground">
                {formatarModulos(tenant.modulosContratados)}
              </TableCell>
              <TableCell>
                <TenantStatusBadge status={tenant.status} />
              </TableCell>
              <TableCell>
                <CelulaDoGuia onboarding={tenant.onboarding} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

/** `null` quando o cálculo daquele tenant falhou: "—" e segue a lista. */
function CelulaDoGuia({ onboarding }) {
  if (!onboarding || !Number.isFinite(onboarding.score)) {
    return <span className="text-muted-foreground">—</span>;
  }

  const conclusao = descreverConclusao(onboarding.conclusao);

  return (
    <div className="grid gap-0.5">
      <span className="tabular-nums">{onboarding.score}%</span>
      {conclusao && <span className="text-xs text-muted-foreground">{conclusao}</span>}
    </div>
  );
}

function formatarModulos(modulos) {
  if (!Array.isArray(modulos) || modulos.length === 0) {
    return '—';
  }

  return modulos.map(rotuloDoModulo).join(', ');
}
