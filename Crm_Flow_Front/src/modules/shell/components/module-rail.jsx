/**
 * @file Renderiza module rail, na área de navegação, expondo os estados e eventos necessários à
 * interface.
 */
import { CircleHelp } from 'lucide-react';
import { motion } from 'motion/react';
import { Link, useLocation } from 'react-router-dom';

import { MatizMark } from '@/components/matiz-brand';
import { TRANSITION_FAST } from '@/components/motion/motion-tokens';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';
import { SinoNotificacoes } from '@/modules/notificacoes/components/sino-notificacoes';

import { getInitials } from '../lib/user-initials';
import { AccountMenu } from './account-menu';

const ITEM_BASE =
  'relative grid size-9.5 place-items-center rounded-xl outline-none transition-colors duration-150 focus-visible:ring-3 focus-visible:ring-sidebar-ring';
const ITEM_INACTIVE =
  'text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-foreground';
const ITEM_ACTIVE = 'text-primary';

function RailLink({ item, isActive, layoutScope, onNavigate, onSelectModule }) {
  const Icon = item.icon;
  const content = (
    <>
      {isActive && (
        <>
          <motion.span
            layoutId={`${layoutScope}-module-rail-pill`}
            transition={TRANSITION_FAST}
            className="theme-rail-pill absolute inset-0 rounded-xl border border-primary/25 bg-primary/16 shadow-xs"
            aria-hidden="true"
          />
          <motion.span
            layoutId={`${layoutScope}-module-rail-bar`}
            transition={TRANSITION_FAST}
            className="theme-rail-bar absolute inset-y-2 -left-2.5 w-0.5 rounded-full bg-primary"
            aria-hidden="true"
          />
        </>
      )}
      <Icon className="relative z-10 size-4.5" aria-hidden="true" />
    </>
  );

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          onSelectModule ? (
            <button
              type="button"
              onClick={() => onSelectModule(item)}
              data-module={item.key}
              aria-label={item.label}
              aria-pressed={isActive}
              className={cn(ITEM_BASE, 'cursor-pointer', isActive ? ITEM_ACTIVE : ITEM_INACTIVE)}
            >
              {content}
            </button>
          ) : (
            <Link
              to={item.path}
              onClick={onNavigate}
              data-module={item.key}
              aria-label={item.label}
              aria-current={isActive ? 'page' : undefined}
              className={cn(ITEM_BASE, isActive ? ITEM_ACTIVE : ITEM_INACTIVE)}
            >
              {content}
            </Link>
          )
        }
      />
      <TooltipContent side="right">{item.label}</TooltipContent>
    </Tooltip>
  );
}

/** @param {{ modules: import('@/lib/modules-registry').ModuleEntry[], activeModuleKey?: string | null, onSelectModule?: (entry: import('@/lib/modules-registry').ModuleEntry) => void, onOpenShortcuts?: () => void, onStartTour?: () => void, showAccountMenu?: boolean }} props */
export function ModuleRail({
  modules,
  activeModuleKey = null,
  onSelectModule,
  onOpenShortcuts,
  onStartTour,
  onNavigate,
  showAccountMenu = false,
  className,
  layoutScope = 'desktop',
}) {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const initials = getInitials(user?.nome, user?.email);

  const isItemActive = (item) =>
    activeModuleKey ? item.key === activeModuleKey : pathname.startsWith(item.path);

  return (
    <nav
      data-tour={layoutScope === 'desktop' ? 'shell-rail' : undefined}
      className={cn(
        'theme-module-rail flex w-15 shrink-0 flex-col items-center overflow-y-auto border-r border-sidebar-border bg-sidebar py-3',
        className,
      )}
      aria-label="Módulos"
    >
      <Tooltip>
        <TooltipTrigger
          render={
            <Link
              to="/dashboard"
              onClick={onNavigate}
              aria-label="Matiz — Ir para o início"
              className="mb-3 grid size-9.5 place-items-center rounded-xl outline-none transition-transform duration-150 hover:scale-105 hover:bg-sidebar-accent focus-visible:ring-3 focus-visible:ring-sidebar-ring"
            >
              <MatizMark variant="dark" className="size-7" />
            </Link>
          }
        />
        <TooltipContent side="right">Matiz · Início</TooltipContent>
      </Tooltip>

      <div className="mb-3 h-px w-6 bg-sidebar-border" aria-hidden="true" />

      <div className="flex flex-col items-center gap-1.5">
        {modules.map((entry) => (
          <RailLink
            key={entry.key}
            item={entry}
            isActive={isItemActive(entry)}
            layoutScope={layoutScope}
            onNavigate={onNavigate}
            onSelectModule={onSelectModule}
          />
        ))}
      </div>

      <div className="mt-auto flex flex-col items-center gap-1.5 pt-3">
        <div className="mb-1.5 h-px w-6 bg-sidebar-border" aria-hidden="true" />

        {onStartTour && (
          <Tooltip>
            <TooltipTrigger
              render={
                <button
                  type="button"
                  onClick={onStartTour}
                  aria-label="Iniciar tutorial desta tela"
                  className={cn(ITEM_BASE, ITEM_INACTIVE)}
                >
                  <CircleHelp className="size-4.5" aria-hidden="true" />
                </button>
              }
            />
            <TooltipContent side="right">Tutorial desta tela</TooltipContent>
          </Tooltip>
        )}

        {/* Core, sem flag: todo usuário logado tem o sino. */}
        <SinoNotificacoes onNavigate={onNavigate} triggerClassName={cn(ITEM_BASE, ITEM_INACTIVE)} />

        {/* Quando não há PageSidebar (ex.: em /configuracoes), o menu da conta fica acessível pelo avatar no Rail. */}
        {showAccountMenu && user && (
          <AccountMenu
            side="right"
            align="end"
            onNavigate={onNavigate}
            onOpenShortcuts={onOpenShortcuts}
            onStartTour={onStartTour}
            trigger={
              <button
                type="button"
                data-tour={layoutScope === 'desktop' ? 'shell-account-menu' : undefined}
                aria-label="Abrir menu da conta"
                title={user.nome || user.email}
                className={cn(
                  ITEM_BASE,
                  'cursor-pointer border border-sidebar-border bg-card text-xs font-semibold text-foreground shadow-xs hover:border-border-strong',
                )}
              >
                {initials}
              </button>
            }
          />
        )}
      </div>
    </nav>
  );
}
