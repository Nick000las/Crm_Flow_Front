/**
 * @file Renderiza tenants table, na área de administração, expondo os estados e eventos
 * necessários à interface.
 */
import { Building2, Search } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

import { TabelaVazia } from '@/components/loading-skeletons';
import { ModulePlaceholder } from '@/components/module-placeholder';
import { TextoCortado } from '@/components/texto-cortado';
import { Button } from '@/components/ui/button';
import { Table, TableCell, TableColumnsHeader, TableRow } from '@/components/ui/table';
import { useEsperou } from '@/hooks/use-esperou';
import { cn } from '@/lib/utils';
import { CorpoDaTabela } from '@/modules/crm/components/corpo-da-tabela';

import { MODELO_EMPRESAS } from '../lib/modelos-de-tabela';
import { rotuloDoModulo } from '../lib/modulos';
import { TenantStatusBadge } from './tenant-status-badge';

export function TenantsTable({ tenants, acaoVazio, filtrado = false, onLimparFiltros }) {
  const navigate = useNavigate();

  // A tabela que volta de um filtro sem resultado entra; a que já veio pronta entra com a tela.
  const vazia = useEsperou(tenants.length === 0);

  if (tenants.length === 0) {
    if (filtrado) {
      return (
        <TabelaVazia modelo={MODELO_EMPRESAS}>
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
        </TabelaVazia>
      );
    }

    return (
      <TabelaVazia modelo={MODELO_EMPRESAS}>
        <ModulePlaceholder
          icon={Building2}
          title="Nenhuma empresa cadastrada"
          description="Crie a primeira empresa para começar."
        >
          {acaoVazio}
        </ModulePlaceholder>
      </TabelaVazia>
    );
  }

  return (
    <div
      className={cn(
        'theme-data-table overflow-x-auto rounded-xl border border-border',
        vazia && 'flow-aparece',
      )}
    >
      <Table className="block max-md:[&>tbody]:block md:table" modelo={MODELO_EMPRESAS}>
        <TableColumnsHeader className="hidden md:table-header-group" modelo={MODELO_EMPRESAS} />

        <CorpoDaTabela id="tenants" ordem={tenants.map((tenant) => tenant.id)}>
          {tenants.map((tenant) => (
            <TableRow
              className="grid grid-cols-1 cursor-pointer py-2 hover:bg-muted/40 md:table-row md:py-0"
              data-interactive="true"
              data-item-animado={tenant.id}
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
                  className="block underline-offset-4 outline-none hover:underline focus-visible:underline"
                  to={`/admin/tenants/${tenant.id}`}
                >
                  <TextoCortado className="block md:truncate">{tenant.nome}</TextoCortado>
                </Link>
              </TableCell>
              <TableCell className="block py-1 whitespace-normal wrap-anywhere text-muted-foreground md:table-cell md:py-3">
                <TextoCortado className="block md:truncate">{tenant.subdomain}</TextoCortado>
              </TableCell>
              <TableCell className="block py-1 whitespace-normal text-muted-foreground md:table-cell md:py-3">
                <TextoCortado className="block md:truncate">
                  {formatarModulos(tenant.modulosContratados)}
                </TextoCortado>
              </TableCell>
              <TableCell className="block py-1 md:table-cell md:py-3">
                <TenantStatusBadge status={tenant.status} />
              </TableCell>
            </TableRow>
          ))}
        </CorpoDaTabela>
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
