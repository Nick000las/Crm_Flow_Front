/**
 * @file Organiza a tela de tenant detail page, na área de administração, e coordena navegação,
 * consultas e ações do usuário.
 */
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { FormSkeleton } from '@/components/loading-skeletons';
import { LoadingState } from '@/components/loading-state';
import { Surge } from '@/components/motion/surge';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAdminAuth } from '@/hooks/use-admin-auth';

import { DeleteTenantDialog } from '../components/delete-tenant-dialog';
import { TenantFeaturesSection } from '../components/tenant-features-section';
import { TenantIdentitySection } from '../components/tenant-identity-section';
import { TenantModulesSection } from '../components/tenant-modules-section';
import { TenantStatusSection } from '../components/tenant-status-section';
import { useTenant } from '../hooks/use-tenant';

const TENANT_ERROR_ID = 'admin-tenant-error';

export default function TenantDetailPage() {
  const { tenantId } = useParams();
  const navigate = useNavigate();
  const { authApi } = useAdminAuth();
  const { tenant, carregando, atualizando, erro, recarregar } = useTenant(authApi, tenantId);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const trilha = [{ label: 'Empresas', to: '/admin/tenants' }];

  if (carregando) {
    return (
      <div className="mx-auto w-full max-w-formulario">
        <PageHeader trail={trilha} title="Empresa" />
        <div className="grid gap-6">
          <FormSkeleton fields={4} label="Carregando dados da empresa…" />
          <FormSkeleton fields={2} label="Carregando módulos e recursos…" />
        </div>
      </div>
    );
  }

  if (erro && !tenant) {
    return (
      <div className="mx-auto w-full max-w-formulario">
        <PageHeader trail={trilha} title="Empresa" />
        <div className="grid gap-2">
          <ApiErrorAlert error={erro} id={TENANT_ERROR_ID} />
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
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-formulario">
      <PageHeader trail={trilha} description={tenant.subdomain} title={tenant.nome} />

      <div className="flow-entra grid gap-6" aria-busy={atualizando}>
        <Surge gap={5} primeiro visivel={Boolean(erro)}>
          <ApiErrorAlert error={erro} id={TENANT_ERROR_ID} />
        </Surge>
        {atualizando && <LoadingState somenteLeitor label="Atualizando dados da empresa…" />}
        {/* Sem `key` de remontagem: depois de um salvamento bem-sucedido o
            estado local de cada seção já é igual ao que foi gravado — é o que
            faz os botões voltarem a ficar desabilitados. Remontar aqui só
            apagaria a confirmação de "salvo" no instante em que ela aparece. */}
        <div data-tour="admin-tenant-identity" className="grid gap-6">
          <TenantIdentitySection adminApi={authApi} onSaved={recarregar} tenant={tenant} />

          <TenantStatusSection adminApi={authApi} onSaved={recarregar} tenant={tenant} />
        </div>

        <div data-tour="admin-tenant-modules" className="grid gap-6">
          <TenantModulesSection adminApi={authApi} onSaved={recarregar} tenant={tenant} />
          <TenantFeaturesSection adminApi={authApi} onSaved={recarregar} tenant={tenant} />
        </div>

        <Card data-tour="admin-tenant-danger" className="border-destructive/30">
          <CardHeader>
            <CardTitle>Excluir empresa</CardTitle>
            <CardDescription>
              Remove a empresa e os dados dela. A ação não pode ser desfeita.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => setIsDeleteOpen(true)} variant="destructive">
              Excluir empresa
            </Button>
          </CardContent>
        </Card>
      </div>

      <DeleteTenantDialog
        adminApi={authApi}
        onDeleted={() => navigate('/admin/tenants', { replace: true })}
        onOpenChange={setIsDeleteOpen}
        open={isDeleteOpen}
        tenant={tenant}
      />
    </div>
  );
}
