/**
 * @file Renderiza kanban card, na área de Kanban, expondo os estados e eventos necessários à
 * interface.
 */
import { createContext, useContext, useState } from 'react';
import {
  AlertOctagon,
  Archive,
  ArrowDown,
  ArrowRightLeft,
  ArrowUp,
  CalendarDays,
  CheckCircle2,
  CheckSquare,
  Flag,
  MessageSquare,
  MoreHorizontal,
  UserRound,
} from 'lucide-react';
import { useIsPresent } from 'motion/react';

import { ItemPresente } from '@/components/motion/presenca';
import { TrocaDeConteudo } from '@/components/motion/troca-de-conteudo';
import { TextoCortado } from '@/components/texto-cortado';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useBoundedNativeDrag } from '@/hooks/use-bounded-native-drag';
import { cn } from '@/lib/utils';

import { formatDueDate, getCardDetails, getDueState, PRIORITIES } from '../lib/card-details';
import { getStageAge } from '../lib/flow';
import { MemberAvatar } from './member-avatar';

const ROTULO_SEM_RESPONSAVEL = 'Sem responsável';

const ChavesDoQuadro = createContext(new Set());

/** Informa às colunas quais cards continuam no quadro, para só esmaecer quem saiu dele. */
export function CardsDoQuadro({ chaves, children }) {
  return <ChavesDoQuadro value={chaves}>{children}</ChavesDoQuadro>;
}

/**
 * Lugar de um card na coluna, dentro de `PresencaDeItens`. O card arquivado ou excluído esmaece; o que
 * mudou de coluna ou foi filtrado some na hora, sem deixar cópia na origem.
 *
 * @param {{ chave: string }} props a mesma `key` do item
 */
export function LugarDoCard({ chave, ...props }) {
  const presente = useIsPresent();
  const noQuadro = useContext(ChavesDoQuadro).has(chave);

  if (!presente && noQuadro) {
    return null;
  }

  return <ItemPresente {...props} deslocar={false} />;
}

export function KanbanCard({
  card,
  now,
  selectionControl,
  column,
  columns,
  member,
  busy,
  moving = false,
  draggable,
  onOpen,
  onMove,
  onArchive,
  members = [],
  onQuickUpdate,
  onDropTarget,
  onDragStop,
  readOnly = false,
}) {
  const [dragging, setDragging] = useState(false);
  const boundedDrag = useBoundedNativeDrag(draggable);
  const details = getCardDetails(card);
  const stageAge = getStageAge(card, now, column.regrasFluxo?.diasSemMovimento);
  const dependencies = details.dependencias ?? [];
  const pendingDependencies = dependencies.filter(
    (id) =>
      !(
        columns.flatMap((item) => item.cards).find((item) => item.id === id) ??
        card.dependenciasResolvidas?.find((item) => item.id === id)
      )?.dadosExtras?.prazoConcluido,
  );
  const due = getDueState(details.prazo, details.prazoConcluido);
  const completed = details.checklist.filter((item) => item.concluido).length;
  const priority = PRIORITIES.find((item) => item.value === details.prioridade);
  const hasPriority = Boolean(priority && priority.value !== 'sem_prioridade');
  const commentsCount = card.commentsCount ?? 0;

  // O que o card mostra: se mudar (aqui ou por outra pessoa), ele esmaece uma vez. A posição fica de
  // fora porque quem mudou de lugar já desliza.
  const conteudo = JSON.stringify([
    card.titulo,
    card.responsavelId,
    card.dadosExtras,
    commentsCount,
    pendingDependencies.length,
  ]);

  // O texto cortado fica acima do link esticado do título (para mostrar a dica): abre igual.
  const abrirDetalhes = () => !busy && onOpen('details');

  return (
    <Card
      as="article"
      layout="plain"
      className="kb-card group relative p-3.5"
      aria-busy={moving}
      data-dragging={dragging}
      draggable={draggable}
      onDragStart={(event) => {
        event.dataTransfer.setData('text/plain', card.id);
        boundedDrag.start(event);
        setDragging(true);
      }}
      onDragEnd={() => {
        boundedDrag.stop();
        setDragging(false);
        onDragStop?.();
      }}
      onDragOver={(event) => {
        if (draggable) {
          event.preventDefault();
          event.stopPropagation();

          const bounds = event.currentTarget.getBoundingClientRect();

          onDropTarget(
            card.id,
            event.clientY < bounds.top + bounds.height / 2 ? 'before' : 'after',
          );
        }
      }}
    >
      {selectionControl}
      <TrocaDeConteudo chave={conteudo} deslocar={false}>
        {stageAge && (
          <p
            className={`mb-2 text-2xs ${stageAge.stale ? 'font-medium text-warning' : 'text-muted-foreground'}`}
          >
            {stageAge.label}
            {stageAge.stale ? ' · Sem movimentação' : ''}
          </p>
        )}
        {/* Prioridade e etiquetas numa única linha; o código do card fica no editor. */}
        {(hasPriority || details.etiquetas.length > 0) && (
          <div className="mb-2 flex flex-wrap items-center gap-1">
            {hasPriority && (
              <span className="kb-priority" data-priority={priority.value}>
                {priority.label}
              </span>
            )}
            {details.etiquetas.map((label) => (
              <span key={label.id} className="kb-label" data-color={label.cor}>
                {label.nome}
              </span>
            ))}
          </div>
        )}

        {/* O título cobre o card inteiro (after:inset-0): clicar em qualquer ponto abre o card. */}
        <button
          type="button"
          disabled={busy}
          onClick={abrirDetalhes}
          className="block w-full cursor-pointer rounded-sm text-left text-sm font-semibold leading-snug text-foreground transition-colors group-hover:text-primary after:absolute after:inset-0 after:rounded-[inherit] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
        >
          {card.titulo}
        </button>

        {/* Preview da descrição */}
        {details.descricao && (
          <TextoCortado
            as="p"
            onClick={abrirDetalhes}
            className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground"
          >
            {details.descricao}
          </TextoCortado>
        )}

        {details.proximaAcao && !details.proximaAcao.concluida && (
          <div className="mt-2 rounded-md border border-border bg-muted/30 p-2 text-xs">
            <p className="font-medium">Próxima ação: {details.proximaAcao.titulo}</p>
            <p className="text-muted-foreground">
              {formatDueDate(details.proximaAcao.data)}
              {details.proximaAcao.lembrar ? ' · Lembrete por e-mail' : ''}
            </p>
          </div>
        )}
        {pendingDependencies.length > 0 && (
          <p className="mt-2 text-xs text-warning">
            Aguardando {pendingDependencies.length} dependência(s)
          </p>
        )}
        {/* Bloqueio */}
        {details.bloqueio && (
          <div className="mt-2 flex items-start gap-1.5 rounded-md border border-destructive/25 bg-destructive/10 px-2 py-1.5 text-2xs font-medium text-destructive">
            <AlertOctagon className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <TextoCortado className="line-clamp-2" onClick={abrirDetalhes}>
              {details.bloqueio}
              {details.bloqueioResponsavelId &&
                ` · ${members.find((item) => item.id === details.bloqueioResponsavelId)?.nome ?? 'Responsável indisponível'}`}
            </TextoCortado>
          </div>
        )}

        {/* Rodapé: prazo, checklist e comentários à esquerda; responsável e ações à direita. */}
        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            {due && (
              <span className="kb-due" data-state={due.key} title={due.label}>
                <CalendarDays className="h-3 w-3" aria-hidden="true" />
                <span className="sr-only">Prazo: </span>
                {formatDueDate(details.prazo)}
                <span className="sr-only">. {due.label}</span>
              </span>
            )}
            {details.checklist.length > 0 && (
              <span className="kb-checklist-count">
                <CheckSquare className="h-3 w-3" aria-hidden="true" />
                <span aria-hidden="true">
                  {completed}/{details.checklist.length}
                </span>
                <span className="sr-only">
                  Checklist: {completed} de {details.checklist.length} itens concluídos
                </span>
              </span>
            )}
            {commentsCount > 0 && (
              <button
                type="button"
                disabled={busy}
                onClick={() => onOpen('comments')}
                className="relative z-10 inline-flex cursor-pointer items-center gap-1 rounded-md px-1 text-xs text-muted-foreground tabular-nums outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40"
              >
                <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                {commentsCount}
                <span className="sr-only">
                  {commentsCount === 1 ? ' comentário' : ' comentários'}
                </span>
              </button>
            )}
          </div>

          <div className="relative z-10 flex shrink-0 items-center gap-0.5">
            {/* As ações ficam antes: escondidas, não afastam o responsável da borda. */}
            {!readOnly && (
              <DropdownMenu>
                <DropdownMenuTrigger
                  disabled={busy}
                  aria-label={`Ações do card ${card.titulo}`}
                  title="Mover, atribuir, priorizar ou arquivar"
                  className={cn(
                    buttonVariants({ variant: 'ghost', size: 'icon-xs' }),
                    'size-8 text-muted-foreground hover:text-foreground sm:size-6.5 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:group-focus-within:opacity-100 data-popup-open:opacity-100',
                  )}
                >
                  <MoreHorizontal className="size-4" aria-hidden="true" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52">
                  <DropdownMenuSub>
                    <DropdownMenuSubTrigger>
                      <ArrowRightLeft aria-hidden="true" />
                      Mover para
                    </DropdownMenuSubTrigger>
                    <DropdownMenuSubContent>
                      <DropdownMenuRadioGroup
                        value={column.id}
                        onValueChange={(columnId) =>
                          onMove(
                            columnId,
                            columns.find((item) => item.id === columnId).cards.length,
                          )
                        }
                      >
                        {columns.map((item) => (
                          <DropdownMenuRadioItem closeOnClick key={item.id} value={item.id}>
                            {item.nome}
                          </DropdownMenuRadioItem>
                        ))}
                      </DropdownMenuRadioGroup>
                    </DropdownMenuSubContent>
                  </DropdownMenuSub>
                  <DropdownMenuSub>
                    <DropdownMenuSubTrigger>
                      <UserRound aria-hidden="true" />
                      Responsável
                    </DropdownMenuSubTrigger>
                    <DropdownMenuSubContent className="max-h-72 overflow-y-auto">
                      <DropdownMenuRadioGroup
                        value={card.responsavelId ?? ''}
                        onValueChange={(id) => onQuickUpdate({ responsavelId: id || null })}
                      >
                        <DropdownMenuRadioItem closeOnClick value="">
                          {ROTULO_SEM_RESPONSAVEL}
                        </DropdownMenuRadioItem>
                        {members.map((item) => (
                          <DropdownMenuRadioItem closeOnClick key={item.id} value={item.id}>
                            {item.nome}
                          </DropdownMenuRadioItem>
                        ))}
                      </DropdownMenuRadioGroup>
                    </DropdownMenuSubContent>
                  </DropdownMenuSub>
                  <DropdownMenuSub>
                    <DropdownMenuSubTrigger>
                      <Flag aria-hidden="true" />
                      Prioridade
                    </DropdownMenuSubTrigger>
                    <DropdownMenuSubContent>
                      <DropdownMenuRadioGroup
                        value={details.prioridade}
                        onValueChange={(prioridade) =>
                          onQuickUpdate({ dadosExtras: { prioridade } })
                        }
                      >
                        {PRIORITIES.map((item) => (
                          <DropdownMenuRadioItem closeOnClick key={item.value} value={item.value}>
                            {item.label}
                          </DropdownMenuRadioItem>
                        ))}
                      </DropdownMenuRadioGroup>
                    </DropdownMenuSubContent>
                  </DropdownMenuSub>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    disabled={column.cards[0].id === card.id}
                    onClick={() => onMove(column.id, column.cards.indexOf(card) - 1)}
                  >
                    <ArrowUp aria-hidden="true" />
                    Subir na coluna
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    disabled={column.cards.at(-1).id === card.id}
                    onClick={() => onMove(column.id, column.cards.indexOf(card) + 1)}
                  >
                    <ArrowDown aria-hidden="true" />
                    Descer na coluna
                  </DropdownMenuItem>
                  {details.prazo && (
                    <DropdownMenuItem
                      onClick={() =>
                        onQuickUpdate({ dadosExtras: { prazoConcluido: !details.prazoConcluido } })
                      }
                    >
                      <CheckCircle2 aria-hidden="true" />
                      {details.prazoConcluido ? 'Reabrir prazo' : 'Concluir prazo'}
                    </DropdownMenuItem>
                  )}
                  {onArchive && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={onArchive}>
                        <Archive aria-hidden="true" />
                        Arquivar
                      </DropdownMenuItem>
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            {member ? (
              <span title={`Responsável: ${member.nome}`} className="inline-flex">
                <MemberAvatar
                  name={member.nome}
                  className="size-6! flex-none! bg-primary/12! text-3xs! text-primary!"
                />
                <span className="sr-only">Responsável: {member.nome}</span>
              </span>
            ) : (
              <span
                title={ROTULO_SEM_RESPONSAVEL}
                className="grid size-6 place-items-center rounded-full border border-dashed border-border-strong text-muted-foreground"
              >
                <UserRound className="h-3 w-3" aria-hidden="true" />
                <span className="sr-only">{ROTULO_SEM_RESPONSAVEL}</span>
              </span>
            )}
          </div>
        </div>
      </TrocaDeConteudo>
    </Card>
  );
}
