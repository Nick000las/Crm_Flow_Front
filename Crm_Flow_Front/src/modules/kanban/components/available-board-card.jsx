/**
 * @file Renderiza available board card, na área de Kanban, expondo os estados e eventos
 * necessários à interface.
 */
import { ArrowRight, Eye, KanbanSquare, Settings2, Users } from 'lucide-react';
import { Link } from 'react-router-dom';

import { InteractiveCard } from '@/components/motion/interactive-card';
import { Badge } from '@/components/ui/badge';

import { ehQuadroDeEntidade, rotaDoQuadro } from '../lib/board-modo';
import { getBoardTypeLabel } from '../lib/board-types';

const ROTULO_PADRAO = getBoardTypeLabel(null);

export function AvailableBoardCard({ board }) {
  const isEntity = ehQuadroDeEntidade(board);
  const isReadOnly = !isEntity && board.canEdit === false;

  return (
    <Link
      to={rotaDoQuadro(board)}
      className="group block h-full rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <InteractiveCard data-module="kanban" className="theme-module-card flex h-full flex-col p-5">
        <div className="mb-4 flex items-center justify-between gap-2">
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
            <span>Gerenciado em CRM · Pipelines</span>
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
}
