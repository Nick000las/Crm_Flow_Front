/**
 * @file Define as rotas de app routes, na área de aplicação, conectando telas ou endpoints aos
 * seus pontos de entrada.
 */
import { Navigate, useLocation, useRoutes } from 'react-router-dom';

import { AppSplashLoader } from '@/components/app-splash-loader';
import { SessionRecovery } from '@/components/session-recovery';
import { useAuth } from '@/hooks/useAuth';
import { temAceitePendente } from '@/lib/legal';
import { janelaDeExportacao } from '@/modules/crm/lib/exportacao';
import JanelaDeExportacaoPage from '@/modules/crm/pages/janela-de-exportacao-page';
import AceiteLegalPage from '@/modules/legal/pages/aceite-legal-page';

import { useAdminRoutes } from './(admin)/admin.routes';
import { appRoutes } from './(app)/app.routes';
import AppLayout from './(app)/app-layout';
import { useAuthRoutes } from './(auth)/auth.routes';

export default function AppRoutes() {
  const { user, isAuthenticated, loading, sessionError, retrySession } = useAuth();
  const { pathname } = useLocation();
  const isAdminRoute = pathname === '/admin' || pathname.startsWith('/admin/');
  const authRoutes = useAuthRoutes();
  const adminRoutes = useAdminRoutes();

  // `useRoutes` precisa ser chamado em toda renderização — o portão de
  // carregamento fica depois dele, não antes.
  const element = useRoutes([
    { path: 'admin', children: adminRoutes },
    ...authRoutes,
    {
      path: '/',
      // Portão de acesso: sem sessão, o elemento-pai redireciona e os
      // filhos nunca chegam a renderizar. O `*` de `appRoutes` já cobre
      // qualquer rota desconhecida, então não há catch-all no topo.
      element: isAuthenticated ? <AppLayout /> : <Navigate to="/login" replace />,
      children: appRoutes,
    },
  ]);

  if (!isAdminRoute && loading) {
    return <AppSplashLoader label="Preparando seu ambiente…" />;
  }

  if (!isAdminRoute && sessionError) {
    return <SessionRecovery error={sessionError} onRetry={retrySession} />;
  }

  // Conta cancelada na janela de 30 dias (M5): o DONO só exporta. Vem antes do aceite
  // (não é pedido nesse modo) e toma o lugar do app — sem shell, sem sockets.
  if (!isAdminRoute && isAuthenticated && janelaDeExportacao(user)) {
    return <JanelaDeExportacaoPage />;
  }

  // Aceite legal pendente (M2): o back responde 403 em todo o resto, então a
  // tela de aceite toma o lugar do app — sem menu e sem conectar os sockets,
  // que só montam dentro do `AppShell`. O `/admin` tem sessão própria.
  // A sessão de suporte (M4) não passa pelo portão legal: o back nem o aplica.
  if (!isAdminRoute && isAuthenticated && !user?.impersonacao && temAceitePendente(user)) {
    return <AceiteLegalPage />;
  }

  return element;
}
