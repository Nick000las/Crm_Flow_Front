/**
 * @file Barra lateral única do app: todos os módulos e suas páginas visíveis de uma vez, busca
 * rápida, ajuda, notificações e conta. Recolhe para uma coluna de ícones no desktop.
 */
import { useState } from 'react';
import { ChevronsUpDown, CircleHelp, PanelLeftClose, PanelLeftOpen, Search, X } from 'lucide-react';
import { Link } from 'react-router-dom';

import { MatizLogo } from '@/components/matiz-brand';
import { ItemPresente, Presenca, PresencaDeItens } from '@/components/motion/presenca';
import { TextoCortado } from '@/components/texto-cortado';
import { useDestino } from '@/hooks/use-destino';
import { useAuth } from '@/hooks/useAuth';
import { ATALHO_MENU, isMacPlatform } from '@/lib/keyboard-shortcuts';
import { isPageActive } from '@/lib/modules-registry';
import { rotuloDoRole } from '@/lib/roles';
import { cn } from '@/lib/utils';
import { ROTAS_ATENDIMENTO } from '@/modules/atendimento/constants';
import { ContadorDoInbox } from '@/modules/atendimento/inbox/components/contador-do-inbox';
import { SinoNotificacoes } from '@/modules/notificacoes/components/sino-notificacoes';

import { alternarGrupo, ehGrupo, estaAberto, grupoAtivo, secaoAtiva } from '../lib/grupos-menu';
import { lerLargura, salvarLargura } from '../lib/largura-menu';
import { getInitials } from '../lib/user-initials';
import { AccountMenu } from './account-menu';
import { GrupoExpandido, GrupoRecolhido } from './nav-grupo';
import { ICON_ONLY, ITEM, ITEM_IDLE, NavItem, WithTooltip } from './nav-item';
import { RedimensionarMenu } from './redimensionar-menu';

/** Item do rodapé que, em altura baixa, divide a linha com o vizinho. */
const MEIA_LINHA =
  '[@media(max-height:700px)]:w-auto [@media(max-height:700px)]:min-w-0 [@media(max-height:700px)]:flex-auto';

/**
 * @param {{
 *   modules: import('@/lib/modules-registry').ModuleEntry[],
 *   collapsed?: boolean,
 *   onToggleCollapsed?: () => void,
 *   onNavigate?: () => void,
 *   onClose?: () => void,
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
  onClose,
  gruposAbertos = [],
  onChangeGruposAbertos,
  onOpenPalette,
  onOpenShortcuts,
  onStartTour,
  layoutScope = 'desktop',
  className,
}) {
  const { pathname } = useDestino();
  const { user } = useAuth();
  const isDesktop = layoutScope === 'desktop';
  const [largura, setLargura] = useState(lerLargura);
  const [arrastando, setArrastando] = useState(false);
  const redimensiona = isDesktop && !collapsed && Boolean(onToggleCollapsed);
  const rotuloDoAlternador = collapsed ? 'Expandir menu' : 'Recolher menu';
  const IconeDoAlternador = collapsed ? PanelLeftOpen : PanelLeftClose;
  const BOTAO_DO_TOPO =
    'grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg text-sidebar-foreground/60 outline-none transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:ring-3 focus-visible:ring-sidebar-ring';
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
        'theme-app-sidebar relative flex shrink-0 flex-col overflow-x-clip bg-sidebar text-sidebar-foreground transition-[width] duration-(--motion-duration-standard) ease-(--motion-ease-standard)',
        collapsed ? 'w-16' : 'w-64',
        // Arrastando, a largura segue o ponteiro sem a transição atrasar.
        arrastando && 'select-none transition-none',
        isDesktop && 'border-r border-sidebar-border',
        // Tela muito baixa: rola o menu inteiro, e não só uma fresta entre topo e rodapé.
        '[@media(max-height:500px)]:overflow-y-auto',
        className,
      )}
      aria-label="Navegação do Matiz"
      style={redimensiona ? { width: largura } : undefined}
    >
      {/* Fechar e abrir ficam no mesmo ponto: o primeiro botão do topo, nos dois estados. */}
      <div className="flex h-14 shrink-0 items-center gap-2 px-4 [@media(max-height:500px)]:sticky [@media(max-height:500px)]:top-0 [@media(max-height:500px)]:z-10 [@media(max-height:500px)]:h-11 [@media(max-height:500px)]:bg-sidebar">
        {isDesktop && onToggleCollapsed && (
          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-label={rotuloDoAlternador}
            aria-keyshortcuts={ATALHO_MENU}
            title={`${rotuloDoAlternador} (${ATALHO_MENU})`}
            className={BOTAO_DO_TOPO}
          >
            <IconeDoAlternador className="flow-aparece size-4" aria-hidden="true" />
          </button>
        )}
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar menu"
            className={BOTAO_DO_TOPO}
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        )}
        <Presenca deslocar={false} visivel={!collapsed}>
          <Link
            to="/dashboard"
            onClick={onNavigate}
            aria-label="Matiz — Ir para o início"
            className="flex min-w-0 items-center rounded-lg px-1 py-1 outline-none focus-visible:ring-3 focus-visible:ring-sidebar-ring"
          >
            <MatizLogo theme="dark" className="h-7 w-auto max-w-none" />
          </Link>
        </Presenca>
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
                // Um pixel a menos que os outros itens: a borda ocupa o lugar dele.
                collapsed && 'px-[11px]',
              )}
            >
              <Search className="size-4 shrink-0" aria-hidden="true" />
              <Presenca
                as="span"
                className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden whitespace-nowrap"
                deslocar={false}
                visivel={!collapsed}
              >
                <TextoCortado className="flex-1 truncate text-left">
                  Buscar ou ir para…
                </TextoCortado>
                <kbd className="shrink-0 rounded border border-sidebar-border px-1.5 py-0.5 text-2xs font-medium pointer-coarse:hidden">
                  {shortcutLabel}
                </kbd>
              </Presenca>
            </button>
          </WithTooltip>
        </div>
      )}

      <nav
        data-tour={isDesktop ? 'shell-rail' : undefined}
        aria-label="Módulos"
        className="rolagem-com-indicio relative flex-1 overflow-x-hidden overflow-y-auto px-3 py-2 [@media(max-height:700px)]:py-1 [@media(max-height:500px)]:flex-none [@media(max-height:500px)]:overflow-visible"
      >
        {/* Recolhido e expandido têm alturas diferentes: um esmaece por cima do outro. */}
        <PresencaDeItens>
          <ItemPresente
            className="space-y-1 [@media(max-height:700px)]:space-y-0.5"
            deslocar={false}
            key={collapsed ? 'icones' : 'completo'}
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
                      entry.pages[0]?.path === ROTAS_ATENDIMENTO.INBOX ? (
                        <ContadorDoInbox />
                      ) : undefined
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
          </ItemPresente>
        </PresencaDeItens>
      </nav>

      {/* Em altura baixa, ajuda e notificações dividem uma linha e sobra espaço para os módulos. */}
      <div
        className={cn(
          'grid shrink-0 grid-cols-1 gap-0.5 border-t border-sidebar-border px-3 py-3 [@media(max-height:700px)]:py-1.5',
          !collapsed && '[@media(max-height:700px)]:flex [@media(max-height:700px)]:flex-wrap',
        )}
      >
        {onStartTour && (
          <WithTooltip show={collapsed} label="Tutorial desta tela">
            <button
              type="button"
              onClick={onStartTour}
              aria-label={collapsed ? 'Ajuda e tutorial' : undefined}
              className={cn(
                ITEM,
                ITEM_IDLE,
                'flow-aparece cursor-pointer',
                collapsed ? ICON_ONLY : MEIA_LINHA,
              )}
            >
              <CircleHelp
                className="size-4 shrink-0 text-sidebar-foreground/60"
                aria-hidden="true"
              />
              <Presenca
                as="span"
                className="whitespace-nowrap"
                deslocar={false}
                visivel={!collapsed}
              >
                Ajuda<span className="[@media(max-height:700px)]:sr-only"> e tutorial</span>
              </Presenca>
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
            collapsed ? ICON_ONLY : MEIA_LINHA,
          )}
        />

        {user && (
          <div
            className="mt-1 min-w-0 [@media(max-height:700px)]:mt-0 [@media(max-height:700px)]:basis-full"
            data-tour={isDesktop ? 'shell-account-menu' : undefined}
          >
            <AccountMenu
              side={collapsed ? 'right' : 'top'}
              align={collapsed ? 'end' : 'start'}
              onNavigate={onNavigate}
              onOpenShortcuts={onOpenShortcuts}
              trigger={
                <button
                  type="button"
                  aria-label={collapsed ? `Menu da conta de ${user.nome || user.email}` : undefined}
                  title={collapsed ? user.nome || user.email : undefined}
                  className={cn(
                    'group flex w-full cursor-pointer items-center gap-2.5 rounded-lg p-1.5 text-left outline-none transition-colors hover:bg-sidebar-accent focus-visible:ring-3 focus-visible:ring-sidebar-ring data-popup-open:bg-sidebar-accent',
                    collapsed && 'px-1',
                  )}
                >
                  <span
                    className="grid size-8 shrink-0 place-items-center rounded-full bg-sidebar-primary/15 text-xs font-semibold text-sidebar-primary"
                    aria-hidden="true"
                  >
                    {initials}
                  </span>
                  <Presenca
                    as="span"
                    className="flex min-w-0 flex-1 items-center gap-2.5"
                    deslocar={false}
                    visivel={!collapsed}
                  >
                    <span className="min-w-0 flex-1">
                      <TextoCortado
                        quebrarNoToque={false}
                        className="block truncate text-sm font-medium text-sidebar-foreground"
                      >
                        {user.nome || user.email}
                      </TextoCortado>
                      <TextoCortado className="block truncate text-xs text-sidebar-foreground/55">
                        {user.role ? rotuloDoRole(user.role) : user.email}
                      </TextoCortado>
                    </span>
                    <ChevronsUpDown
                      className="size-3.5 shrink-0 text-sidebar-foreground/50"
                      aria-hidden="true"
                    />
                  </Presenca>
                </button>
              }
            />
          </div>
        )}
      </div>

      {redimensiona && (
        <RedimensionarMenu
          largura={largura}
          onArrastando={setArrastando}
          onMudar={setLargura}
          onRecolher={onToggleCollapsed}
          onSoltar={salvarLargura}
        />
      )}
    </aside>
  );
}
