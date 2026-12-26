/**
 * @file Área master: auth própria, deliberadamente fora do `useAuth` do tenant — estar logado
 * como tenant não muda nada aqui, nem o contrário. É um hook, e não uma constante, porque o
 * portão depende da sessão master.
 */
import { Navigate } from 'react-router-dom';

import { AppSplashLoader } from '@/components/app-splash-loader';
import { SessionRecovery } from '@/components/session-recovery';
import { useAdminAuth } from '@/hooks/use-admin-auth';
import AcessosPage from '@/modules/admin/pages/acessos-page';
import AdminLoginPage from '@/modules/admin/pages/admin-login-page';
import ArmazenamentoPage from '@/modules/admin/pages/armazenamento-page';
import DemandasAssistentePage from '@/modules/admin/pages/demandas-assistente-page';
import DocumentosLegaisPage from '@/modules/admin/pages/documentos-legais-page';
import MetricasAdminPage from '@/modules/admin/pages/metricas-admin-page';
import StatusAdminPage from '@/modules/admin/pages/status-admin-page';
import TenantDetailPage from '@/modules/admin/pages/tenant-detail-page';
import TenantsPage from '@/modules/admin/pages/tenants-page';
import TrialPage from '@/modules/admin/pages/trial-page';
import UsoIaAdminPage from '@/modules/admin/pages/uso-ia-page';

import AdminLayout from './admin-layout';

/**
 * Área master: auth própria, deliberadamente fora do `useAuth` do tenant —
 * estar logado como tenant não muda nada aqui, nem o contrário.
 *
 * É um hook, e não uma constante, porque o portão depende da sessão master.
 */
export function useAdminRoutes() {
  const { isAuthenticated, loading, sessionError, retrySession } = useAdminAuth();
  const sessionPending = loading || sessionError;
  const sessionLoading = loading ? (
    <AppSplashLoader variant="admin" label="Verificando acesso administrativo…" />
  ) : (
    <SessionRecovery error={sessionError} onRetry={retrySession} />
  );

  return [
    {
      path: 'login',
      element: sessionPending ? (
        sessionLoading
      ) : isAuthenticated ? (
        <Navigate to="/admin" replace />
      ) : (
        <AdminLoginPage />
      ),
    },
    {
      // Mesmo portão de `app-routes.jsx`: sem sessão master o elemento-pai
      // redireciona e os filhos nunca chegam a renderizar. O catch-all daqui
      // cobre qualquer rota desconhecida sob `/admin`.
      element: sessionPending ? (
        sessionLoading
      ) : isAuthenticated ? (
        <AdminLayout />
      ) : (
        <Navigate to="/admin/login" replace />
      ),
      children: [
        { index: true, element: <Navigate to="tenants" replace /> },
        { path: 'tenants', element: <TenantsPage /> },
        { path: 'tenants/:tenantId', element: <TenantDetailPage /> },
        { path: 'trial', element: <TrialPage /> },
        { path: 'armazenamento', element: <ArmazenamentoPage /> },
        { path: 'uso-ia', element: <UsoIaAdminPage /> },
        { path: 'metricas', element: <MetricasAdminPage /> },
        { path: 'assistente', element: <DemandasAssistentePage /> },
        { path: 'documentos-legais', element: <DocumentosLegaisPage /> },
        { path: 'acessos', element: <AcessosPage /> },
        { path: 'status', element: <StatusAdminPage /> },
        { path: '*', element: <Navigate to="/admin" replace /> },
      ],
    },
  ];
}
