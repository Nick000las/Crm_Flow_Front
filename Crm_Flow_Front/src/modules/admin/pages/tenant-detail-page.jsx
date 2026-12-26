/**
 * @file Organiza a tela de tenant detail page, na área de administração, e coordena navegação,
 * consultas e ações do usuário.
 */
import { useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { FormSkeleton } from '@/components/loading-skeletons';
import { LoadingState } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { TabelaDeExportacoes } from '@/components/tabela-de-exportacoes';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAdminAuth } from '@/hooks/use-admin-auth';

import { DeleteTenantDialog } from '../components/delete-tenant-dialog';
import { TenantAceitesTab } from '../components/tenant-aceites-tab';
import { TenantAcessosTab } from '../components/tenant-acessos-tab';
import { TenantFeaturesSection } from '../components/tenant-features-section';
import { TenantGuiaTab } from '../components/tenant-guia-tab';
import { TenantHistoricoTab } from '../components/tenant-historico-tab';
import { TenantIdentitySection } from '../components/tenant-identity-section';
import { TenantLimiteEmailsSection } from '../components/tenant-limite-emails-section';
import { TenantModulesSection } from '../components/tenant-modules-section';
import { TenantOrigemCobrancaSection } from '../components/tenant-origem-cobranca-section';
import { TenantPagamentosTab } from '../components/tenant-pagamentos-tab';
import { TenantStatusSection } from '../components/tenant-status-section';
import { TenantSuporteTab } from '../components/tenant-suporte-tab';
import { TenantTrialSection } from '../components/tenant-trial-section';
import { useTenant } from '../hooks/use-tenant';
import { podeExcluirTenant } from '../lib/tenant-exclusao';

const TENANT_ERROR_ID = 'admin-tenant-error';
const ABAS = [
  'dados',
  'historico',
  'pagamentos',
  'aceites',
  'guia',
  'suporte',
  'acessos',
  'exportacoes',
];

export default function TenantDetailPage() {
  const { tenantId } = useParams();
  const navigate = useNavigate();
  const { authApi } = useAdminAuth();
  const { tenant, carregando, atualizando, erro, recarregar } = useTenant(authApi, tenantId);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const abaDaUrl = searchParams.get('aba');
  const aba = ABAS.includes(abaDaUrl) ? abaDaUrl : 'dados';

  function trocarAba(proxima) {
    setSearchParams(
      (atuais) => {
        const params = new URLSearchParams(atuais);

        if (proxima === 'dados') {
          params.delete('aba');
        } else {
          params.set('aba', proxima);
        }

        return params;
      },
      { replace: true },
    );
  }

  const trilha = [{ label: 'Tenants', to: '/admin/tenants' }];

  if (carregando) {
    return (
      <>
        <PageHeader trail={trilha} title="Tenant" />
        <div className="grid gap-6">
          <FormSkeleton fields={4} label="Carregando dados do tenant…" />
          <FormSkeleton fields={2} label="Carregando módulos e recursos…" />
        </div>
      </>
    );
  }

  if (erro && !tenant) {
    return (
      <>
        <PageHeader trail={trilha} title="Tenant" />
        <ApiErrorAlert error={erro} id={TENANT_ERROR_ID} />
      </>
    );
  }

  return (
    <>
      <PageHeader trail={trilha} description={tenant.subdomain} title={tenant.nome} />

      <Tabs onValueChange={trocarAba} value={aba}>
        <TabsList className="max-w-full overflow-x-auto" variant="line">
          <TabsTrigger value="dados">Dados</TabsTrigger>
          <TabsTrigger value="historico">Histórico</TabsTrigger>
          <TabsTrigger value="pagamentos">Pagamentos</TabsTrigger>
          <TabsTrigger value="aceites">Aceites legais</TabsTrigger>
          <TabsTrigger value="guia">Guia</TabsTrigger>
          <TabsTrigger value="suporte">Suporte</TabsTrigger>
          <TabsTrigger value="acessos">Acessos</TabsTrigger>
          <TabsTrigger value="exportacoes">Exportações</TabsTrigger>
        </TabsList>

        <TabsContent className="pt-4" value="dados">
          <div className="grid gap-6" aria-busy={atualizando}>
            {erro && <ApiErrorAlert error={erro} id={TENANT_ERROR_ID} />}
            {atualizando && <LoadingState inline label="Atualizando dados do tenant…" />}
            {/* Sem `key` de remontagem: depois de um salvamento bem-sucedido o
                estado local de cada seção já é igual ao que foi gravado — é o que
                faz os botões voltarem a ficar desabilitados. Remontar aqui só
                apagaria a confirmação de "salvo" no instante em que ela aparece. */}
            <div data-tour="admin-tenant-identity" className="grid gap-6">
              <TenantIdentitySection adminApi={authApi} onSaved={recarregar} tenant={tenant} />

              <TenantStatusSection adminApi={authApi} onSaved={recarregar} tenant={tenant} />
              <TenantTrialSection adminApi={authApi} onSaved={recarregar} tenant={tenant} />
              <TenantOrigemCobrancaSection
                adminApi={authApi}
                onSaved={recarregar}
                tenant={tenant}
              />
            </div>

            <div data-tour="admin-tenant-modules" className="grid gap-6">
              <TenantModulesSection adminApi={authApi} onSaved={recarregar} tenant={tenant} />
              <TenantFeaturesSection adminApi={authApi} onSaved={recarregar} tenant={tenant} />
              {Number.isInteger(tenant.limiteEmailsDia) && (
                <TenantLimiteEmailsSection
                  adminApi={authApi}
                  key={tenant.limiteEmailsDia}
                  onSaved={recarregar}
                  tenant={tenant}
                />
              )}
            </div>

            <Card data-tour="admin-tenant-danger" className="border-destructive/30">
              <CardHeader>
                <CardTitle>Excluir tenant</CardTitle>
                <CardDescription>
                  {podeExcluirTenant(tenant)
                    ? 'Remove a conta e os dados associados. A ação não pode ser desfeita.'
                    : 'Só uma empresa cancelada pode ser excluída, depois dos 30 dias para exportar os dados. Troque o status acima para cancelar.'}
                </CardDescription>
              </CardHeader>
              {podeExcluirTenant(tenant) && (
                <CardContent>
                  <Button onClick={() => setIsDeleteOpen(true)} variant="destructive">
                    Excluir tenant
                  </Button>
                </CardContent>
              )}
            </Card>
          </div>
        </TabsContent>

        <TabsContent className="pt-4" value="historico">
          <TenantHistoricoTab adminApi={authApi} fuso={tenant.fusoHorario} tenantId={tenant.id} />
        </TabsContent>

        <TabsContent className="pt-4" value="pagamentos">
          <TenantPagamentosTab adminApi={authApi} onLancado={recarregar} tenant={tenant} />
        </TabsContent>

        <TabsContent className="pt-4" value="aceites">
          <TenantAceitesTab adminApi={authApi} tenantId={tenant.id} />
        </TabsContent>

        <TabsContent className="pt-4" value="guia">
          <TenantGuiaTab adminApi={authApi} tenantId={tenant.id} />
        </TabsContent>

        <TabsContent className="pt-4" value="suporte">
          <TenantSuporteTab adminApi={authApi} subdomain={tenant.subdomain} tenantId={tenant.id} />
        </TabsContent>

        <TabsContent className="pt-4" value="acessos">
          <TenantAcessosTab adminApi={authApi} tenantId={tenant.id} />
        </TabsContent>

        <TabsContent className="pt-4" value="exportacoes">
          <TabelaDeExportacoes
            api={authApi}
            path={`/admin/tenants/${encodeURIComponent(tenant.id)}/exportacoes`}
          />
        </TabsContent>
      </Tabs>

      <DeleteTenantDialog
        adminApi={authApi}
        onDeleted={() => navigate('/admin/tenants', { replace: true })}
        onOpenChange={setIsDeleteOpen}
        open={isDeleteOpen}
        tenant={tenant}
      />
    </>
  );
}
