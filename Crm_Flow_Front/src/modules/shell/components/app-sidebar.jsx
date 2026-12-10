/**
 * @file Barra lateral única do app: todos os módulos e suas páginas visíveis de uma vez, busca
 * rápida, ajuda, notificações e conta. Recolhe para uma coluna de ícones no desktop.
 */
import { useState } from 'react';
import { ChevronsUpDown, CircleHelp, PanelLeftClose, PanelLeftOpen, Search } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';

import { MatizLogo, MatizMark } from '@/components/matiz-brand';
import { useAuth } from '@/hooks/useAuth';
import { ATALHO_MENU, isMacPlatform } from '@/lib/keyboard-shortcuts';
import { isPageActive } from '@/lib/modules-registry';
import { rotuloDoRole } from '@/lib/roles';
import { cn } from '@/lib/utils';
import { ROTAS_ATENDIMENTO } from '@/modules/atendimento/constants';
import { ContadorDoInbox } from '@/modules/atendimento/inbox/components/contador-do-inbox';
import { SinoNotificacoes } from '@/modules/notificacoes/components/sino-notificacoes';

import { alternarGrupo, ehGrupo, estaAberto, grupoAtivo, secaoAtiva } from '../lib/grupos-menu';
import { getInitials } from '../lib/user-initials';
import { AccountMenu } from './account-menu';
import { GrupoExpandido, GrupoRecolhido } from './nav-grupo';
import { ICON_ONLY, ITEM, ITEM_IDLE, NavItem, WithTooltip } from './nav-item';

/**
 * @param {{
 *   modules: import('@/lib/modules-registry').ModuleEntry[],
 *   collapsed?: boolean,
 *   onToggleCollapsed?: () => void,
 *   onNavigate?: () => void,
 *   gruposAbertos?: string[],
 *   onChangeGruposAbertos?: (grupos: string[]) => void,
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
  gruposAbertos = [],
  onChangeGruposAbertos,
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
  const ativo = grupoAtivo(modules, pathname, isPageActive);
  // Fechar o grupo da tela de propósito vale só até ela trocar de grupo.
  const [fechadoPelaPessoa, setFechadoPelaPessoa] = useState(null);
  const [ativoVisto, setAtivoVisto] = useState(ativo);
  const estadoDosGrupos = { salvos: gruposAbertos, ativo, fechadoPelaPessoa };

  if (ativoVisto !== ativo) {
    setAtivoVisto(ativo);
    setFechadoPelaPessoa(null);
  }

  const alternar = (chave) => {
    const proximo = alternarGrupo(chave, estadoDosGrupos);

    setFechadoPelaPessoa(proximo.fechadoPelaPessoa);
    onChangeGruposAbertos?.(proximo.gruposAbertos);
  };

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
            aria-keyshortcuts={ATALHO_MENU}
            title={`Recolher menu (${ATALHO_MENU})`}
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
        className="flex-1 space-y-1 overflow-y-auto px-3 py-2"
      >
        {modules.map((entry) => {
          if (!ehGrupo(entry)) {
            return (
              <NavItem
                key={entry.key}
                to={entry.path}
                label={entry.label}
                icon={entry.icon}
                active={isPageActive(entry.pages[0] ?? entry, pathname)}
                collapsed={collapsed}
                onNavigate={onNavigate}
                trailing={
                  entry.pages[0]?.path === ROTAS_ATENDIMENTO.INBOX ? <ContadorDoInbox /> : undefined
                }
              />
            );
          }

          const secaoAtivaKey = secaoAtiva(entry, pathname, isPageActive);

          if (collapsed) {
            return (
              <GrupoRecolhido
                key={entry.key}
                entry={entry}
                secaoAtivaKey={secaoAtivaKey}
                onNavigate={onNavigate}
              />
            );
          }

          return (
            <GrupoExpandido
              key={entry.key}
              entry={entry}
              scope={layoutScope}
              aberto={estaAberto(entry.key, estadoDosGrupos)}
              onToggle={() => alternar(entry.key)}
              secaoAtivaKey={secaoAtivaKey}
              onNavigate={onNavigate}
            />
          );
        })}
      </nav>

      <div className="grid gap-0.5 border-t border-sidebar-border px-3 py-3">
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
          <WithTooltip show label={`Expandir menu (${ATALHO_MENU})`}>
            <button
              type="button"
              onClick={onToggleCollapsed}
              aria-label="Expandir menu"
              aria-keyshortcuts={ATALHO_MENU}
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
