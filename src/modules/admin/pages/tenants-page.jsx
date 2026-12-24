/**
 * @file Organiza a tela de tenants page, na área de administração, e coordena navegação,
 * consultas e ações do usuário.
 */
import { useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { AsyncContent, TableSkeleton } from '@/components/loading-skeletons';
import { LoadingState } from '@/components/loading-state';
import { Surge } from '@/components/motion/surge';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { Skeleton } from '@/components/ui/skeleton';
import { useAdminAuth } from '@/hooks/use-admin-auth';

import { CreateTenantDialog } from '../components/create-tenant-dialog';
import { TenantsTable } from '../components/tenants-table';
import { useTenants } from '../hooks/use-tenants';
import { MODELO_EMPRESAS } from '../lib/modelos-de-tabela';
import { getTenantStatusLabel, TENANT_STATUS_OPTIONS } from '../lib/tenant-status';

const TENANTS_ERROR_ID = 'admin-tenants-error';

export default function TenantsPage() {
  const navigate = useNavigate();
  const { authApi } = useAdminAuth();
  const { tenants, carregando, atualizando, erro, recarregar } = useTenants(authApi);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [busca, setBusca] = useState('');
  const [statusFiltro, setStatusFiltro] = useState('');

  const tenantsFiltrados = useMemo(() => {
    const termo = busca.trim().toLocaleLowerCase('pt-BR');

    return (tenants ?? []).filter((tenant) => {
      if (statusFiltro && tenant.status !== statusFiltro) {
        return false;
      }

      if (!termo) {
        return true;
      }

      return (
        String(tenant.nome ?? '')
          .toLocaleLowerCase('pt-BR')
          .includes(termo) ||
        String(tenant.subdomain ?? '')
          .toLocaleLowerCase('pt-BR')
          .includes(termo)
      );
    });
  }, [tenants, busca, statusFiltro]);

  const botaoNovo = (
    <Button data-tour="admin-tenants-new" onClick={() => setIsCreateOpen(true)}>
      <Plus aria-hidden="true" />
      Nova empresa
    </Button>
  );

  return (
    <div className="mx-auto w-full max-w-tabela">
      <PageHeader actions={botaoNovo} title="Empresas" />

      <AsyncContent
        loading={carregando}
        skeleton={
          <div className="grid gap-3">
            {/* A busca e o filtro, que só aparecem com as empresas. */}
            <div className="flex flex-col gap-2 sm:flex-row">
              <Skeleton className="h-8 rounded-lg sm:w-72" />
              <Skeleton className="h-8 rounded-lg sm:w-44" />
            </div>
            <TableSkeleton label="Carregando empresas…" modelo={MODELO_EMPRESAS} />
          </div>
        }
      >
        {erro && !tenants ? (
          <div className="grid gap-2">
            <ApiErrorAlert error={erro} id={TENANTS_ERROR_ID} />
            <Button
              className="w-fit"
              loading={atualizando}
              onClick={recarregar}
              size="sm"
              type="button"
              variant="outline"
            >
              Tentar de novo
            </Button>
          </div>
        ) : (
          <section
            aria-label="Lista de empresas"
            aria-busy={atualizando}
            className="grid grid-cols-1 gap-3"
          >
            <Surge gap={3} primeiro visivel={Boolean(erro)}>
              <ApiErrorAlert error={erro} id={TENANTS_ERROR_ID} />
            </Surge>
            {atualizando && <LoadingState somenteLeitor label="Atualizando empresas…" />}
            {tenants && tenants.length > 0 && (
              <div
                data-tour="admin-tenants-filters"
                className="flex flex-col gap-2 sm:flex-row sm:items-center"
              >
                <Input
                  aria-label="Buscar empresas"
                  onChange={(event) => setBusca(event.target.value)}
                  placeholder="Buscar por nome ou subdomínio…"
                  startIcon={Search}
                  size="sm"
                  className="text-sm"
                  type="search"
                  value={busca}
                  wrapperClassName="sm:w-72 sm:flex-none"
                />
                <div className="sm:w-44">
                  <NativeSelect
                    size="sm"
                    aria-label="Filtrar por status"
                    onChange={(event) => setStatusFiltro(event.target.value)}
                    value={statusFiltro}
                  >
                    <option value="">Status: Todos</option>
                    {TENANT_STATUS_OPTIONS.map((opcao) => (
                      <option key={opcao} value={opcao}>
                        {getTenantStatusLabel(opcao)}
                      </option>
                    ))}
                  </NativeSelect>
                </div>
              </div>
            )}
            <div data-tour="admin-tenants-table">
              <TenantsTable
                acaoVazio={botaoNovo}
                filtrado={Boolean(busca.trim() || statusFiltro)}
                onLimparFiltros={() => {
                  setBusca('');
                  setStatusFiltro('');
                }}
                tenants={tenantsFiltrados}
              />
            </div>
          </section>
        )}
      </AsyncContent>

      <CreateTenantDialog
        adminApi={authApi}
        onCreated={async (created) => {
          await recarregar();

          const createdId = created?.tenantId ?? created?.id;

          if (createdId) {
            navigate(`/admin/tenants/${encodeURIComponent(createdId)}`);
          }
        }}
        onOpenChange={setIsCreateOpen}
        open={isCreateOpen}
      />
    </div>
  );
}
