/**
 * @file Cartão de um quadro. O cartão inteiro abre o quadro; para a gestão, o menu "⋯" configura e
 * exclui (só quadros nativos: a estrutura do funil é do CRM).
 */
import {
  ArrowRight,
  Eye,
  KanbanSquare,
  MoreHorizontal,
  Pencil,
  Settings2,
  Trash2,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';

import { InteractiveCard } from '@/components/motion/interactive-card';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

import { ehQuadroDeEntidade, rotaDoQuadro } from '../lib/board-modo';
import { getBoardTypeLabel } from '../lib/board-types';

const ROTULO_PADRAO = getBoardTypeLabel(null);

function BoardMenu({ board, busy, onConfigure, onDelete }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Ações do quadro ${board.nome}`}
        className={cn(
          buttonVariants({ variant: 'ghost', size: 'icon-sm' }),
          'absolute top-6 right-4 z-10 text-muted-foreground hover:text-foreground',
        )}
        disabled={busy}
      >
        <MoreHorizontal aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem onClick={onConfigure}>
          <Pencil aria-hidden="true" />
          Configurar quadro
        </DropdownMenuItem>
        <DropdownMenuItem onClick={onDelete} variant="destructive">
          <Trash2 aria-hidden="true" />
          Excluir quadro
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * @param {{
 *   board: object,
 *   busy?: boolean,
 *   onConfigure?: () => void,
 *   onDelete?: () => void,
 * }} props sem `onConfigure`, o cartão não tem menu
 */
export function AvailableBoardCard({ board, busy = false, onConfigure, onDelete }) {
  const isEntity = ehQuadroDeEntidade(board);
  const isReadOnly = !isEntity && board.canEdit === false;

  const link = (
    <Link
      to={rotaDoQuadro(board)}
      className="group block h-full rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <InteractiveCard data-module="kanban" className="theme-module-card flex h-full flex-col p-5">
        <div className={cn('mb-4 flex items-center justify-between gap-2', onConfigure && 'pr-9')}>
          <span
            className="theme-module-icon grid size-10 shrink-0 place-items-center rounded-lg border border-border bg-surface text-foreground transition-colors group-hover:border-primary/40 group-hover:bg-primary/10 group-hover:text-primary"
            aria-hidden="true"
          >
            <KanbanSquare className="size-5" strokeWidth={1.6} />
          </span>
          <div className="flex flex-wrap items-center justify-end gap-1.5">
            {isReadOnly && (
              <Badge variant="outline" className="gap-1 font-normal text-muted-foreground">
                <Eye className="size-3" aria-hidden="true" />
                Somente leitura
              </Badge>
            )}
            {board.boardType && getBoardTypeLabel(board.boardType) !== ROTULO_PADRAO && (
              <Badge variant="secondary" className="font-normal">
                {getBoardTypeLabel(board.boardType)}
              </Badge>
            )}
          </div>
        </div>

        <h2 className="mb-1.5 flex items-start justify-between gap-2 text-base font-semibold tracking-tight break-words text-foreground group-hover:text-primary">
          <span className="min-w-0">{board.nome}</span>
          <ArrowRight
            className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
            aria-hidden="true"
          />
        </h2>

        {isEntity ? (
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Settings2 className="size-3.5 shrink-0" aria-hidden="true" />
            <span>Gerenciado em CRM · Funis</span>
          </p>
        ) : (
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Users className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="tabular-nums">{board.totalParticipantes}</span>
            <span>{board.totalParticipantes === 1 ? 'participante' : 'participantes'}</span>
          </p>
        )}
      </InteractiveCard>
    </Link>
  );

  if (!onConfigure) {
    return link;
  }

  return (
    <div className="relative h-full">
      {link}
      <BoardMenu board={board} busy={busy} onConfigure={onConfigure} onDelete={onDelete} />
    </div>
  );
}
