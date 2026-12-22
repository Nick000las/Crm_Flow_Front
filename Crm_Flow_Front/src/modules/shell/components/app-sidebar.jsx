/**
 * @file Barra lateral única do app: todos os módulos e suas páginas visíveis de uma vez, busca
 * rápida, ajuda, notificações e conta. Recolhe para uma coluna de ícones no desktop.
 */
import {
  ChevronsUpDown,
  CircleHelp,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Sparkles,
} from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';

import { MatizLogo, MatizMark } from '@/components/matiz-brand';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useAuth } from '@/hooks/useAuth';
import { isMacPlatform } from '@/lib/keyboard-shortcuts';
import { isPageActive } from '@/lib/modules-registry';
import { mostrarGuia, resumoDoGuia, ROTA_DO_GUIA, ROTA_DO_ROTEIRO } from '@/lib/onboarding';
import { ROLES, rotuloDoRole } from '@/lib/roles';
import { cn } from '@/lib/utils';
import { ROTAS_ATENDIMENTO } from '@/modules/atendimento/constants';
import { ContadorDoInbox } from '@/modules/atendimento/inbox/components/contador-do-inbox';
import { SinoNotificacoes } from '@/modules/notificacoes/components/sino-notificacoes';

import { getInitials } from '../lib/user-initials';
import { AccountMenu } from './account-menu';

const ITEM =
  'group relative flex min-h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-sm outline-none transition-colors duration-(--motion-duration-fast) focus-visible:ring-3 focus-visible:ring-sidebar-ring';
const ITEM_IDLE =
  'text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground';
const ITEM_ACTIVE = 'bg-sidebar-accent font-medium text-sidebar-foreground';
const ICON_ONLY = 'justify-center px-0';

/** Envolve o item com tooltip só quando a barra está recolhida (o rótulo some). */
function WithTooltip({ show, label, children }) {
  if (!show) {
    return children;
  }

  return (
    <Tooltip>
      <TooltipTrigger render={children} />
      <TooltipContent side="right">{label}</TooltipContent>
    </Tooltip>
  );
}

/** Anel de progresso do guia: o score do resumo do `/me` (pode atrasar até 30 s). */
function AnelDoGuia({ score }) {
  const raio = 7;
  const volta = 2 * Math.PI * raio;
  const valor = Math.max(0, Math.min(100, score));

  return (
    <svg aria-hidden="true" className="size-4 shrink-0 -rotate-90" viewBox="0 0 18 18">
      <circle
        className="stroke-sidebar-foreground/20"
        cx="9"
        cy="9"
        fill="none"
        r={raio}
        strokeWidth="2.5"
      />
      <circle
        className="stroke-sidebar-primary"
        cx="9"
        cy="9"
        fill="none"
        r={raio}
        strokeDasharray={volta}
        strokeDashoffset={volta * (1 - valor / 100)}
        strokeLinecap="round"
        strokeWidth="2.5"
      />
    </svg>
  );
}

function ItemDoGuia({ user, pathname, collapsed, onNavigate }) {
  if (!mostrarGuia(user)) {
    return null;
  }

  const { score } = resumoDoGuia(user);
  const ativo = pathname === ROTA_DO_GUIA;
  const rotulo = `Guia de configuração, ${score}% concluído`;

  return (
    <WithTooltip show={collapsed} label={rotulo}>
      <Link
        to={ROTA_DO_GUIA}
        onClick={onNavigate}
        aria-current={ativo ? 'page' : undefined}
        aria-label={collapsed ? rotulo : undefined}
        className={cn(ITEM, ativo ? ITEM_ACTIVE : ITEM_IDLE, collapsed && ICON_ONLY)}
      >
        <AnelDoGuia score={score} />
        {!collapsed && (
          <>
            <span className="truncate">Guia de configuração</span>
            <span className="ml-auto text-xs tabular-nums text-sidebar-foreground/60">
              {score}%
            </span>
          </>
        )}
      </Link>
    </WithTooltip>
  );
}

function NavItem({ to, label, icon: Icon, active, collapsed, onNavigate, trailing }) {
  return (
    <WithTooltip show={collapsed} label={label}>
      <Link
        to={to}
        onClick={onNavigate}
        aria-current={active ? 'page' : undefined}
        aria-label={collapsed ? label : undefined}
        className={cn(ITEM, active ? ITEM_ACTIVE : ITEM_IDLE, collapsed && ICON_ONLY)}
      >
        {active && (
          <span
            className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-sidebar-primary"
            aria-hidden="true"
          />
        )}
        {Icon && (
          <Icon
            className={cn(
              'size-4 shrink-0 transition-colors',
              active ? 'text-sidebar-primary' : 'text-sidebar-foreground/60',
            )}
            aria-hidden="true"
          />
        )}
        {!collapsed && <span className="truncate">{label}</span>}
        {!collapsed && trailing}
      </Link>
    </WithTooltip>
  );
}

/**
 * @param {{
 *   modules: import('@/lib/modules-registry').ModuleEntry[],
 *   collapsed?: boolean,
 *   onToggleCollapsed?: () => void,
 *   onNavigate?: () => void,
 *   onOpenPalette?: () => void,
 *   onOpenShortcuts?: () => void,
 *   onStartTour?: () => void,
 *   layoutScope?: 'desktop' | 'mobile',
 *   className?: string,
 * }} props
 */
export function AppSidebar({
  modules,
  collapsed = false,
  onToggleCollapsed,
  onNavigate,
  onOpenPalette,
  onOpenShortcuts,
  onStartTour,
  layoutScope = 'desktop',
  className,
}) {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const isDesktop = layoutScope === 'desktop';
  const initials = getInitials(user?.nome, user?.email);
  const shortcutLabel = isMacPlatform() ? '⌘K' : 'Ctrl K';

  return (
    <aside
      data-tour={isDesktop ? 'shell-sidebar' : undefined}
      data-collapsed={collapsed || undefined}
      className={cn(
        'theme-app-sidebar flex shrink-0 flex-col bg-sidebar text-sidebar-foreground transition-[width] duration-(--motion-duration-standard)',
        collapsed ? 'w-16' : 'w-64',
        isDesktop && 'border-r border-sidebar-border',
        className,
      )}
      aria-label="Navegação do Matiz"
    >
      <div
        className={cn(
          'flex h-14 shrink-0 items-center gap-2 px-3',
          collapsed ? 'justify-center' : 'justify-between',
        )}
      >
        <Link
          to="/dashboard"
          onClick={onNavigate}
          aria-label="Matiz — Ir para o início"
          className="flex min-w-0 items-center rounded-lg px-1 py-1 outline-none focus-visible:ring-3 focus-visible:ring-sidebar-ring"
        >
          {collapsed ? (
            <MatizMark variant="dark" className="size-7" />
          ) : (
            <MatizLogo theme="dark" className="h-7 w-auto" />
          )}
        </Link>
        {isDesktop && onToggleCollapsed && !collapsed && (
          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-label="Recolher menu"
            title="Recolher menu"
            className="grid size-8 cursor-pointer place-items-center rounded-lg text-sidebar-foreground/60 outline-none transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:ring-3 focus-visible:ring-sidebar-ring"
          >
            <PanelLeftClose className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {onOpenPalette && (
        <div className="px-3 pb-2">
          <WithTooltip show={collapsed} label={`Buscar (${shortcutLabel})`}>
            <button
              type="button"
              data-tour={isDesktop ? 'shell-command-palette' : undefined}
              onClick={onOpenPalette}
              aria-label={collapsed ? 'Buscar ou ir para…' : undefined}
              className={cn(
                'flex h-9 w-full cursor-pointer items-center gap-2 rounded-lg border border-sidebar-border bg-sidebar-accent/40 px-2.5 text-sm text-sidebar-foreground/60 outline-none transition-colors hover:border-sidebar-foreground/25 hover:text-sidebar-foreground focus-visible:ring-3 focus-visible:ring-sidebar-ring',
                collapsed && ICON_ONLY,
              )}
            >
              <Search className="size-4 shrink-0" aria-hidden="true" />
              {!collapsed && (
                <>
                  <span className="flex-1 truncate text-left">Buscar ou ir para…</span>
                  <kbd className="rounded border border-sidebar-border px-1.5 py-0.5 text-3xs font-medium">
                    {shortcutLabel}
                  </kbd>
                </>
              )}
            </button>
          </WithTooltip>
        </div>
      )}

      <nav
        data-tour={isDesktop ? 'shell-rail' : undefined}
        aria-label="Módulos"
        className="flex-1 space-y-5 overflow-y-auto px-3 py-2"
      >
        {modules.map((entry) => {
          const single = entry.pages.length <= 1;
          const moduleActive = pathname.startsWith(entry.path);

          if (single || collapsed) {
            return (
              <NavItem
                key={entry.key}
                to={entry.path}
                label={entry.label}
                icon={entry.icon}
                active={single ? isPageActive(entry.pages[0] ?? entry, pathname) : moduleActive}
                collapsed={collapsed}
                onNavigate={onNavigate}
                trailing={
                  single && entry.pages[0]?.path === ROTAS_ATENDIMENTO.INBOX ? (
                    <ContadorDoInbox />
                  ) : undefined
                }
              />
            );
          }

          const ModuleIcon = entry.icon;

          return (
            <div key={entry.key} role="group" aria-labelledby={`nav-${layoutScope}-${entry.key}`}>
              <p
                id={`nav-${layoutScope}-${entry.key}`}
                className="eyebrow mb-1 flex items-center gap-2 px-2.5 text-sidebar-foreground/50"
              >
                {ModuleIcon && <ModuleIcon className="size-3.5" aria-hidden="true" />}
                {entry.label}
              </p>
              <div className="grid gap-0.5">
                {entry.pages.map((page) => (
                  <NavItem
                    key={page.key}
                    to={page.path}
                    label={page.label}
                    icon={page.icon}
                    active={isPageActive(page, pathname)}
                    collapsed={false}
                    onNavigate={onNavigate}
                    trailing={
                      page.path === ROTAS_ATENDIMENTO.INBOX ? <ContadorDoInbox /> : undefined
                    }
                  />
                ))}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="grid gap-0.5 border-t border-sidebar-border px-3 py-3">
        <ItemDoGuia collapsed={collapsed} onNavigate={onNavigate} pathname={pathname} user={user} />

        {user?.role === ROLES.DONO && (
          <NavItem
            active={pathname === ROTA_DO_ROTEIRO}
            collapsed={collapsed}
            icon={Sparkles}
            label="Configurar com o assistente"
            onNavigate={onNavigate}
            to={ROTA_DO_ROTEIRO}
          />
        )}

        {onStartTour && (
          <WithTooltip show={collapsed} label="Tutorial desta tela">
            <button
              type="button"
              onClick={onStartTour}
              aria-label={collapsed ? 'Ajuda e tutorial' : undefined}
              className={cn(ITEM, ITEM_IDLE, 'cursor-pointer', collapsed && ICON_ONLY)}
            >
              <CircleHelp
                className="size-4 shrink-0 text-sidebar-foreground/60"
                aria-hidden="true"
              />
              {!collapsed && <span>Ajuda e tutorial</span>}
            </button>
          </WithTooltip>
        )}

        <SinoNotificacoes
          side="right"
          onNavigate={onNavigate}
          label={collapsed ? undefined : 'Notificações'}
          triggerClassName={cn(
            ITEM,
            ITEM_IDLE,
            '[&_svg]:text-sidebar-foreground/60',
            collapsed && ICON_ONLY,
          )}
        />

        {isDesktop && onToggleCollapsed && collapsed && (
          <WithTooltip show label="Expandir menu">
            <button
              type="button"
              onClick={onToggleCollapsed}
              aria-label="Expandir menu"
              className={cn(ITEM, ITEM_IDLE, 'cursor-pointer', ICON_ONLY)}
            >
              <PanelLeftOpen className="size-4" aria-hidden="true" />
            </button>
          </WithTooltip>
        )}

        {user && (
          <div className="mt-1" data-tour={isDesktop ? 'shell-account-menu' : undefined}>
            <AccountMenu
              side={collapsed ? 'right' : 'top'}
              align={collapsed ? 'end' : 'start'}
              onNavigate={onNavigate}
              onOpenShortcuts={onOpenShortcuts}
              onStartTour={onStartTour}
              trigger={
                <button
                  type="button"
                  aria-label={collapsed ? `Menu da conta de ${user.nome || user.email}` : undefined}
                  title={collapsed ? user.nome || user.email : undefined}
                  className={cn(
                    'group flex w-full cursor-pointer items-center gap-2.5 rounded-lg p-1.5 text-left outline-none transition-colors hover:bg-sidebar-accent focus-visible:ring-3 focus-visible:ring-sidebar-ring data-popup-open:bg-sidebar-accent',
                    collapsed && 'justify-center',
                  )}
                >
                  <span
                    className="grid size-8 shrink-0 place-items-center rounded-full bg-sidebar-primary/15 text-xs font-semibold text-sidebar-primary"
                    aria-hidden="true"
                  >
                    {initials}
                  </span>
                  {!collapsed && (
                    <>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-sidebar-foreground">
                          {user.nome || user.email}
                        </span>
                        <span className="block truncate text-xs text-sidebar-foreground/55">
                          {user.role ? rotuloDoRole(user.role) : user.email}
                        </span>
                      </span>
                      <ChevronsUpDown
                        className="size-3.5 shrink-0 text-sidebar-foreground/50"
                        aria-hidden="true"
                      />
                    </>
                  )}
                </button>
              }
            />
          </div>
        )}
      </div>
    </aside>
  );
}
