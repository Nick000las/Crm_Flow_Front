/**
 * @file Casca da área master. Não reusa o `AppShell` do tenant de propósito: aquele depende do
 * `useAuth` e do registry de módulos, e o Rail/Sidebar de dois níveis não descreve esta área —
 * aqui não há módulos, há a plataforma.
 */
import { useState } from 'react';
import { CircleHelp, LogOut } from 'lucide-react';
import { Link } from 'react-router-dom';

import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { ConteudoDaRota } from '@/components/conteudo-da-rota';
import { MatizLogo } from '@/components/matiz-brand';
import { ModalPresence } from '@/components/motion/modal-presence';
import { PageTransition } from '@/components/page-transition';
import { SkipLink } from '@/components/skip-link';
import { ThemeToggle } from '@/components/theme-toggle';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAdminAuth } from '@/hooks/use-admin-auth';
import { useDestino } from '@/hooks/use-destino';
import { useIntencaoDeAbrir } from '@/hooks/use-precarga';
import { useTour } from '@/hooks/use-tour';
import { cn } from '@/lib/utils';
import { PwaStatus } from '@/pwa/pwa-status';

import { TEXTOS_ARMAZENAMENTO as T } from '../lib/armazenamento-textos';
import { TEXTOS_USO_IA_ADMIN } from '../lib/uso-ia-textos';

const navClass = (isActive) =>
  cn(
    'inline-flex items-center whitespace-nowrap rounded-md px-2 py-1.5 sm:px-2.5 text-sm font-medium outline-none pointer-coarse:min-h-11 transition-colors duration-(--motion-duration-fast)',
    'focus-visible:ring-2 focus-visible:ring-sidebar-ring',
    isActive
      ? 'bg-sidebar-accent text-sidebar-accent-foreground'
      : 'text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground',
  );

/** Marca o item pelo destino, já no clique. */
function ItemDoMenu({ to, children }) {
  const { pathname } = useDestino();
  const ativo = pathname === to || pathname.startsWith(`${to}/`);

  return (
    <Link aria-current={ativo ? 'page' : undefined} className={navClass(ativo)} to={to}>
      {children}
    </Link>
  );
}

/**
 * Casca da área master. Não reusa o `AppShell` do tenant de propósito: aquele
 * depende do `useAuth` e do registry de módulos, e o Rail/Sidebar de dois
 * níveis não descreve esta área — aqui não há módulos, há a plataforma.
 */
export function AdminShell({ children }) {
  const { user, logout } = useAdminAuth();
  const { startTour, hasTour } = useTour();

  useIntencaoDeAbrir();

  const [confirmLogout, setConfirmLogout] = useState(false);

  return (
    <div className="app-safe-area flex min-h-dvh min-w-0 flex-col bg-background text-foreground">
      <SkipLink />
      <PwaStatus />
      <header className="top-0 z-40 flex min-h-13 shrink-0 flex-wrap items-center justify-between gap-x-1 gap-y-2 border-b border-sidebar-border bg-sidebar/95 px-3 py-2 text-sidebar-foreground backdrop-blur-sm sm:sticky sm:h-13 sm:gap-x-4 sm:flex-nowrap sm:py-0 sm:px-6 [@media(max-height:500px)]:static">
        <Link
          className="flex shrink-0 items-center gap-2 rounded-lg pointer-coarse:min-h-11 sm:gap-2.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-sidebar-ring"
          to="/admin"
        >
          <MatizLogo layout="horizontal" className="h-6.5" alt="Matiz" />
          <Badge
            variant="outline"
            className="text-2xs tracking-[0.14em] uppercase max-sm:px-1.5 max-sm:tracking-normal"
          >
            master
          </Badge>
        </Link>

        <nav
          aria-label={T.navAriaLabel}
          data-tour="admin-nav"
          className="order-last flex w-full items-center gap-0.5 border-t border-sidebar-border/70 pt-2 sm:order-none sm:w-auto sm:flex-1 sm:gap-1 sm:border-t-0 sm:pt-0"
        >
          <ItemDoMenu to="/admin/tenants">{T.navTenants}</ItemDoMenu>
          <ItemDoMenu to="/admin/armazenamento">{T.navArmazenamento}</ItemDoMenu>
          <ItemDoMenu to="/admin/uso-ia">{TEXTOS_USO_IA_ADMIN.navUsoIa}</ItemDoMenu>
        </nav>

        <div className="flex shrink-0 items-center sm:gap-2">
          {user?.email && (
            <span className="hidden text-xs text-muted-foreground lg:inline">{user.email}</span>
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

      <main
        id="conteudo-principal"
        className="flex min-w-0 flex-1 flex-col"
        data-rolagem="pagina"
        tabIndex={-1}
      >
        <PageTransition className="flex min-w-0 flex-1 flex-col px-4 py-5 sm:px-6">
          <ConteudoDaRota>{children}</ConteudoDaRota>
        </PageTransition>
      </main>

      <ModalPresence>
        {confirmLogout && (
          <ConfirmationDialog
            title="Sair da área administrativa?"
            description="Sua sessão master será encerrada neste navegador. A sessão do app da empresa, se existir, continua aberta."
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
