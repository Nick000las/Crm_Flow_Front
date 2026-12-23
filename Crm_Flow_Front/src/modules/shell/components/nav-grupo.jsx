/**
 * @file Grupo de um módulo no menu lateral: com o menu aberto, cabeçalho com seta que abre e
 * fecha as seções; com o menu recolhido, ícone que mostra as seções numa lista flutuante.
 */
import { ChevronRight } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Link } from 'react-router-dom';

import { MOTION_DURATION, MOTION_EASE } from '@/components/motion/motion-tokens';
import { TextoCortado } from '@/components/texto-cortado';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { ROTAS_ATENDIMENTO } from '@/modules/atendimento/constants';
import { ContadorDoInbox } from '@/modules/atendimento/inbox/components/contador-do-inbox';

import { rotuloConfigurar, separarPaginas } from '../lib/grupos-menu';
import { ICON_ONLY, ITEM, ITEM_ACTIVE, ITEM_IDLE, NavItem } from './nav-item';

const contadorDe = (page) => (page.path === ROTAS_ATENDIMENTO.INBOX ? <ContadorDoInbox /> : null);

/**
 * Seções do grupo e, no fim, "Configurar <módulo>" (rota de configuração que o registry marca).
 *
 * @param {{
 *   entry: import('@/lib/modules-registry').ModuleEntry,
 *   scope: string,
 *   aberto: boolean,
 *   onToggle: () => void,
 *   secaoAtivaKey: string | null,
 *   onNavigate?: () => void,
 * }} props
 */
export function GrupoExpandido({ entry, scope, aberto, onToggle, secaoAtivaKey, onNavigate }) {
  const reduzir = useReducedMotion();
  const { secoes, configuracao } = separarPaginas(entry);
  const Icone = entry.icon;
  const idLista = `nav-${scope}-${entry.key}-secoes`;
  const temAtiva = secaoAtivaKey !== null;
  const transicao = reduzir
    ? { duration: 0 }
    : { duration: MOTION_DURATION.standard, ease: MOTION_EASE };

  return (
    <div data-grupo-menu={entry.key}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={aberto}
        aria-controls={idLista}
        className={cn(
          ITEM,
          ITEM_IDLE,
          'cursor-pointer',
          temAtiva && !aberto && 'text-sidebar-foreground',
        )}
      >
        {Icone && (
          <Icone
            className={cn(
              'size-4 shrink-0',
              temAtiva ? 'text-sidebar-primary' : 'text-sidebar-foreground/60',
            )}
            aria-hidden="true"
          />
        )}
        <TextoCortado className="flex-1 truncate text-left">{entry.label}</TextoCortado>
        <ChevronRight
          className={cn(
            'size-3.5 shrink-0 text-sidebar-foreground/50 transition-transform duration-(--motion-duration-fast) motion-reduce:transition-none',
            aberto && 'rotate-90',
          )}
          aria-hidden="true"
        />
      </button>
      <AnimatePresence initial={false}>
        {aberto && (
          <motion.div
            id={idLista}
            key="secoes"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={transicao}
            className="-mx-1 overflow-hidden px-1"
          >
            <ul className="ml-4 grid gap-0.5 border-l border-sidebar-border py-0.5 pl-2">
              {secoes.map((page) => (
                <li key={page.key}>
                  <NavItem
                    to={page.path}
                    label={page.label}
                    icon={page.icon}
                    active={page.key === secaoAtivaKey}
                    collapsed={false}
                    onNavigate={onNavigate}
                    trailing={contadorDe(page) ?? undefined}
                  />
                </li>
              ))}
              {configuracao && (
                <li className="mt-1 border-t border-sidebar-border pt-1">
                  <NavItem
                    to={configuracao.path}
                    label={rotuloConfigurar(entry)}
                    icon={configuracao.icon}
                    active={configuracao.key === secaoAtivaKey}
                    collapsed={false}
                    onNavigate={onNavigate}
                    // "Configurações do Atendimento" não cabe numa linha na largura padrão.
                    quebrar
                  />
                </li>
              )}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * Menu recolhido: o ícone abre a lista de seções ao passar o mouse, ou por Enter, espaço e seta
 * para baixo com o foco nele; setas navegam, Enter vai e Esc fecha, devolvendo o foco ao ícone.
 *
 * @param {{
 *   entry: import('@/lib/modules-registry').ModuleEntry,
 *   secaoAtivaKey: string | null,
 *   onNavigate?: () => void,
 * }} props
 */
export function GrupoRecolhido({ entry, secaoAtivaKey, onNavigate }) {
  const { secoes, configuracao } = separarPaginas(entry);
  const Icone = entry.icon;
  const temAtiva = secaoAtivaKey !== null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        openOnHover
        delay={120}
        data-grupo-menu={entry.key}
        aria-label={`${entry.label}, seções`}
        render={
          <button
            type="button"
            className={cn(
              ITEM,
              ITEM_IDLE,
              ICON_ONLY,
              'cursor-pointer data-popup-open:bg-sidebar-accent data-popup-open:text-sidebar-foreground',
              temAtiva && ITEM_ACTIVE,
            )}
          />
        }
      >
        {temAtiva && (
          <span
            className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-sidebar-primary"
            aria-hidden="true"
          />
        )}
        {Icone && (
          <Icone
            className={cn(
              'size-4 shrink-0',
              temAtiva ? 'text-sidebar-primary' : 'text-sidebar-foreground/60',
            )}
            aria-hidden="true"
          />
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side="right"
        align="start"
        sideOffset={8}
        className="w-60 rounded-xl border border-border bg-popover p-1.5 shadow-lg"
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel className="px-2.5 py-1.5">{entry.label}</DropdownMenuLabel>
          {secoes.map((page) => (
            <ItemFlutuante
              key={page.key}
              page={page}
              label={page.label}
              ativo={page.key === secaoAtivaKey}
              onNavigate={onNavigate}
            />
          ))}
        </DropdownMenuGroup>
        {configuracao && (
          <>
            <DropdownMenuSeparator className="my-1" />
            <ItemFlutuante
              page={configuracao}
              label={rotuloConfigurar(entry)}
              ativo={configuracao.key === secaoAtivaKey}
              onNavigate={onNavigate}
            />
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function ItemFlutuante({ page, label, ativo, onNavigate }) {
  const Icone = page.icon;

  return (
    <DropdownMenuItem
      className={cn('gap-2.5 rounded-lg px-2.5 py-2', ativo && 'bg-accent font-medium')}
      render={
        <Link to={page.path} onClick={onNavigate} aria-current={ativo ? 'page' : undefined} />
      }
    >
      {Icone && <Icone className="size-4 text-muted-foreground" aria-hidden="true" />}
      <TextoCortado className="flex-1 truncate">{label}</TextoCortado>
      {contadorDe(page)}
    </DropdownMenuItem>
  );
}
