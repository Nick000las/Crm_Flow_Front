/**
 * @file Casca da área master. Não reusa o `AppShell` do tenant de propósito: aquele depende do
 * `useAuth` e do registry de módulos, e o Rail/Sidebar de dois níveis não descreve esta área —
 * aqui não há módulos, há a plataforma.
 */
import { useState } from 'react';
import { CircleHelp, LogOut } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';

import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { MatizLogo } from '@/components/matiz-brand';
import { ModalPresence } from '@/components/motion/modal-presence';
import { PageTransition } from '@/components/page-transition';
import { SkipLink } from '@/components/skip-link';
import { ThemeToggle } from '@/components/theme-toggle';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAdminAuth } from '@/hooks/use-admin-auth';
import { useTour } from '@/hooks/use-tour';
import { cn } from '@/lib/utils';
import { PwaStatus } from '@/pwa/pwa-status';

import { TEXTOS_ARMAZENAMENTO as T } from '../lib/armazenamento-textos';
import { TEXTOS_USO_IA_ADMIN } from '../lib/uso-ia-textos';

const NAV_CLASS = ({ isActive }) =>
  cn(
    'inline-flex items-center whitespace-nowrap rounded-md px-2.5 py-1.5 text-sm font-medium outline-none transition-colors duration-(--motion-duration-fast)',
    'focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-inset focus-visible:-outline-offset-2',
    isActive
      ? 'bg-sidebar-accent text-sidebar-accent-foreground'
      : 'text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground',
  );

/**
 * Casca da área master. Não reusa o `AppShell` do tenant de propósito: aquele
 * depende do `useAuth` e do registry de módulos, e o Rail/Sidebar de dois
 * níveis não descreve esta área — aqui não há módulos, há a plataforma.
 */
export function AdminShell({ children }) {
  const { user, logout } = useAdminAuth();
  const { startTour, hasTour } = useTour();
  const [confirmLogout, setConfirmLogout] = useState(false);

  return (
    <div className="app-safe-area flex min-h-dvh min-w-0 flex-col bg-background text-foreground">
      <SkipLink />
      <PwaStatus />
      <header className="sticky top-0 z-40 flex min-h-13 shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-sidebar-border bg-sidebar/95 px-4 py-2 text-sidebar-foreground backdrop-blur-sm sm:px-6 xl:h-13 xl:flex-nowrap xl:py-0">
        <Link
          className="flex shrink-0 items-center gap-2.5 rounded-lg text-sm outline-none focus-visible:ring-3 focus-visible:ring-sidebar-ring"
          to="/admin"
        >
          <MatizLogo layout="horizontal" className="h-6.5" alt="Matiz" />
          <Badge variant="outline" className="text-3xs tracking-[0.14em] uppercase">
            master
          </Badge>
        </Link>

        <nav
          aria-label={T.navAriaLabel}
          data-tour="admin-nav"
          className="order-last flex w-full min-w-0 items-center gap-1 overflow-x-auto border-t border-sidebar-border/70 pt-2 xl:order-none xl:w-auto xl:flex-1 xl:border-t-0 xl:pt-0"
        >
          <NavLink className={NAV_CLASS} to="/admin/tenants">
            {T.navTenants}
          </NavLink>
          <NavLink className={NAV_CLASS} to="/admin/trial">
            Trial
          </NavLink>
          <NavLink className={NAV_CLASS} to="/admin/metricas">
            Métricas
          </NavLink>
          <NavLink className={NAV_CLASS} to="/admin/armazenamento">
            {T.navArmazenamento}
          </NavLink>
          <NavLink className={NAV_CLASS} to="/admin/uso-ia">
            {TEXTOS_USO_IA_ADMIN.navUsoIa}
          </NavLink>
          <NavLink className={NAV_CLASS} to="/admin/assistente">
            Assistente
          </NavLink>
          <NavLink className={NAV_CLASS} to="/admin/documentos-legais">
            Documentos legais
          </NavLink>
          <NavLink className={NAV_CLASS} to="/admin/acessos">
            Acessos
          </NavLink>
          <NavLink className={NAV_CLASS} to="/admin/status">
            Status
          </NavLink>
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {user?.email && (
            <span className="hidden text-xs text-muted-foreground 2xl:inline">{user.email}</span>
          )}
          {hasTour && (
            <Button
              size="sm"
              variant="ghost"
              onClick={startTour}
              aria-label="Iniciar tutorial desta tela"
            >
              <CircleHelp className="size-3.5" aria-hidden="true" />
              <span className="hidden md:inline">Tutorial</span>
            </Button>
          )}
          <ThemeToggle side="bottom" align="end" />
          <Button
            size="sm"
            variant="ghost"
            aria-label="Sair"
            className="hover:bg-destructive/10 hover:text-destructive"
            onClick={() => setConfirmLogout(true)}
          >
            <LogOut className="size-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Sair</span>
          </Button>
        </div>
      </header>

      <main id="conteudo-principal" tabIndex={-1} className="flex min-w-0 flex-1 flex-col">
        <PageTransition className="flex min-w-0 flex-1 flex-col px-4 py-5 sm:px-6">
          {children}
        </PageTransition>
      </main>

      <ModalPresence>
        {confirmLogout && (
          <ConfirmationDialog
            title="Sair da área administrativa?"
            description="Sua sessão master será encerrada neste navegador. A sessão do app de tenant, se existir, permanece separada."
            confirmLabel="Sair da conta"
            pendingLabel="Saindo…"
            onConfirm={() => logout()}
            onClose={() => setConfirmLogout(false)}
          />
        )}
      </ModalPresence>
    </div>
  );
}
