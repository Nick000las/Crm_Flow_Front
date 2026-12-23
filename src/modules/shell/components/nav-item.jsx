/**
 * @file Peças do menu lateral compartilhadas entre a lista de módulos e os grupos de seções:
 * classes de item, tooltip do menu recolhido e o link de navegação.
 */
import { Link } from 'react-router-dom';

import { TextoCortado } from '@/components/texto-cortado';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

export const ITEM =
  'group relative flex min-h-9 [@media(max-height:700px)]:min-h-8 w-full items-center gap-2.5 rounded-lg px-2.5 text-sm outline-none transition-colors duration-(--motion-duration-fast) focus-visible:ring-3 focus-visible:ring-sidebar-ring';
export const ITEM_IDLE =
  'text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground';
export const ITEM_ACTIVE = 'bg-sidebar-accent font-medium text-sidebar-foreground';
// Sem centralizar: na largura recolhida o ícone já cai no meio, e ele não anda enquanto o menu anima.
export const ICON_ONLY = 'px-3';

/** Traço do item ativo: cresce ao acender e encolhe ao apagar. */
export function TracoAtivo({ ativo }) {
  return (
    <span
      className={cn(
        'absolute inset-y-2 left-0 w-0.5 rounded-full bg-sidebar-primary transition-[opacity,scale] duration-(--motion-duration-standard) ease-(--motion-ease-standard)',
        !ativo && 'scale-y-0 opacity-0',
      )}
      data-traco-ativo={ativo}
      aria-hidden="true"
    />
  );
}

/**
 * Dica do item, só com a barra recolhida (o rótulo some). O item nunca é remontado: perderia o foco e
 * a saída do rótulo. Sem dica, não se anuncia como gatilho, para o `TextoCortado` mostrar a dele.
 */
export function WithTooltip({ show, label, children }) {
  return (
    <Tooltip disabled={!show}>
      <TooltipTrigger data-slot={show ? 'tooltip-trigger' : undefined} render={children} />
      <TooltipContent side="right">{label}</TooltipContent>
    </Tooltip>
  );
}

export function NavItem({
  to,
  label,
  icon: Icon,
  active,
  collapsed,
  onNavigate,
  trailing,
  quebrar,
}) {
  return (
    <WithTooltip show={collapsed} label={label}>
      <Link
        to={to}
        onClick={onNavigate}
        aria-current={active ? 'page' : undefined}
        aria-label={collapsed ? label : undefined}
        className={cn(ITEM, active ? ITEM_ACTIVE : ITEM_IDLE, collapsed && ICON_ONLY)}
      >
        <TracoAtivo ativo={active} />
        {Icon && (
          <Icon
            className={cn(
              'size-4 shrink-0 transition-colors',
              active ? 'text-sidebar-primary' : 'text-sidebar-foreground/60',
            )}
            aria-hidden="true"
          />
        )}
        {!collapsed &&
          (quebrar ? (
            <span className="min-w-0 py-1 leading-snug">{label}</span>
          ) : (
            <TextoCortado className="truncate">{label}</TextoCortado>
          ))}
        {!collapsed && trailing}
      </Link>
    </WithTooltip>
  );
}
