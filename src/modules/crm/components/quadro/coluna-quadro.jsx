/**
 * @file Uma coluna, com a própria paginação. Coluna `ativa: false` é um status desativado que
 * ainda tem cards: aparece, mas não recebe nenhum. Cada coluna custa duas requisições, então a
 * que está fora da tela espera aparecer.
 */
import { useDroppable } from '@dnd-kit/core';
import { Plus } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { ListaAnimada } from '@/components/motion/lista-animada';
import { Presenca } from '@/components/motion/presenca';
import { Surge } from '@/components/motion/surge';
import { TextoCortado } from '@/components/texto-cortado';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useEsperou } from '@/hooks/use-esperou';
import { useVisivelUmaVez } from '@/hooks/use-visivel-uma-vez';
import { cn } from '@/lib/utils';

import { useCardsDaColuna, useResumoDaColuna } from '../../hooks/use-quadro';
import { cardsDasPaginas, colunasDeDestino, somaDoResumo } from '../../lib/quadro';
import { CardQuadro } from './card-quadro';

/**
 * Uma coluna, com a própria paginação. Coluna `ativa: false` é um status
 * desativado que ainda tem cards: aparece, mas não recebe nenhum. Cada coluna
 * custa duas requisições, então a que está fora da tela espera aparecer.
 *
 * @param {{
 *   quadroRef: string,
 *   coluna: import('../../api/quadro.api').ColunaQuadro,
 *   colunas: import('../../api/quadro.api').ColunaQuadro[],
 *   campos: import('../../types').Campo[],
 *   nomePorId: Map<string, string>,
 *   consulta: import('../../lib/quadro-consulta').ConsultaDoQuadro | null,
 *   onAbrir: (card: import('../../api/quadro.api').CardQuadro) => void,
 *   onMover: (
 *     card: import('../../api/quadro.api').CardQuadro,
 *     de: string,
 *     para: import('../../api/quadro.api').ColunaQuadro,
 *   ) => void,
 *   onAdicionar?: () => void,
 *   ehRealcado: (card: import('../../api/quadro.api').CardQuadro) => boolean,
 * }} props `onAdicionar` ausente = sem o botão; `consulta: null` = ainda não dá para buscar;
 *   `ehRealcado` = o card acabou de chegar nesta coluna
 */
export function ColunaQuadro({
  quadroRef,
  coluna,
  colunas,
  campos,
  nomePorId,
  consulta,
  onAbrir,
  onMover,
  onAdicionar,
  ehRealcado,
}) {
  const { isOver, node, setNodeRef } = useDroppable({
    id: coluna.ref,
    data: { coluna },
    disabled: !coluna.ativa,
  });
  const visivel = useVisivelUmaVez(node);
  const cardsQuery = useCardsDaColuna(quadroRef, coluna.ref, consulta, visivel);
  const resumoQuery = useResumoDaColuna(quadroRef, coluna.ref, consulta, visivel);
  const cards = cardsDasPaginas(cardsQuery.data);
  // Card em cache fica com a entrada do quadro; só esmaece o que veio depois do esqueleto.
  const esperou = useEsperou(cardsQuery.isPending);
  const destinos = colunasDeDestino(colunas, coluna.ref);
  const soma = somaDoResumo(resumoQuery.data);
  const total = resumoQuery.data?.total;
  const titulo = coluna.ativa ? coluna.nome : `${coluna.nome} (desativado)`;

  return (
    <section
      aria-label={coluna.nome}
      className={cn(
        'flex w-[min(20rem,calc(100vw-3rem))] shrink-0 flex-col rounded-xl border border-border bg-surface p-3.5 transition-[border-color,background-color,box-shadow] duration-(--motion-duration-fast)',
        isOver && 'border-primary/80 bg-primary/[0.05] ring-2 ring-primary/20',
      )}
      ref={setNodeRef}
    >
      <header className="mb-3 shrink-0 space-y-2 border-b border-border/60 pb-3">
        <div className="flex items-center justify-between gap-2">
          <TextoCortado
            as="h2"
            className="truncate text-sm font-semibold tracking-tight text-foreground"
          >
            {titulo}
          </TextoCortado>
          {total !== undefined && (
            <span className="inline-flex shrink-0 items-center rounded-full bg-muted px-2 py-0.5 text-2xs font-medium text-muted-foreground tabular-nums">
              {total}
            </span>
          )}
        </div>
        <Surge gap={2} visivel={Boolean(soma)}>
          <p className="inline-flex items-center rounded-md border border-border/70 bg-card/70 px-2 py-0.5 text-xs font-medium text-foreground/85 tabular-nums">
            {soma}
          </p>
        </Surge>
      </header>

      <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto pr-0.5 pb-3">
        {cardsQuery.isPending ? (
          <div className="grid gap-2.5" aria-busy="true">
            <span className="sr-only" role="status">
              Carregando negócios de {coluna.nome}…
            </span>
            <Skeleton className="h-24 rounded-xl" />
            <Skeleton className="h-24 rounded-xl" />
          </div>
        ) : cardsQuery.error ? (
          <ApiErrorAlert error={cardsQuery.error} id={`quadro-coluna-${coluna.ref}-erro`} />
        ) : (
          // Um só contêiner para vazio e lista: o primeiro card a chegar não repete a entrada.
          <div
            className={cn(
              'flex flex-col',
              esperou && 'flow-aparece',
              cards.length === 0 && 'flex-1',
            )}
          >
            {cards.length === 0 ? (
              <div
                className={cn(
                  'flex flex-1 items-center justify-center rounded-lg border border-dashed px-3 py-8 text-center text-xs transition-colors duration-(--motion-duration-fast)',
                  isOver
                    ? 'border-primary/50 bg-primary/[0.06] font-medium text-primary'
                    : 'border-border/50 bg-transparent text-muted-foreground',
                )}
              >
                {isOver
                  ? 'Solte o negócio aqui'
                  : consulta?.filtros
                    ? 'Nenhum negócio neste filtro.'
                    : 'Nenhum negócio nesta etapa.'}
              </div>
            ) : (
              <ListaAnimada
                className="flex flex-col gap-2.5"
                ordem={cards.map((card) => card.entidadeId)}
                subir={false}
              >
                {cards.map((card) => (
                  <CardQuadro
                    campos={campos}
                    card={card}
                    colunaRef={coluna.ref}
                    destinos={destinos}
                    key={card.entidadeId}
                    nomePorId={nomePorId}
                    onAbrir={() => onAbrir(card)}
                    onMover={(para) => onMover(card, coluna.ref, para)}
                    realcado={ehRealcado(card)}
                  />
                ))}
              </ListaAnimada>
            )}
          </div>
        )}

        <Presenca deslocar={false} visivel={Boolean(cardsQuery.hasNextPage)}>
          <Button
            aria-busy={cardsQuery.isFetchingNextPage}
            className="w-full"
            disabled={cardsQuery.isFetchingNextPage}
            onClick={() => cardsQuery.fetchNextPage()}
            size="xs"
            type="button"
            variant="outline"
            loading={cardsQuery.isFetchingNextPage}
            loadingText="Carregando…"
          >
            Carregar mais
          </Button>
        </Presenca>
      </div>

      {onAdicionar && coluna.ativa && (
        <Button
          aria-label={`Adicionar em ${coluna.nome}`}
          className="mt-2.5 w-full justify-center border-dashed border-border/90 bg-card/60 text-muted-foreground hover:border-border-strong hover:bg-accent hover:text-foreground"
          onClick={onAdicionar}
          size="sm"
          type="button"
          variant="outline"
        >
          <Plus className="size-4" aria-hidden="true" />
          Adicionar
        </Button>
      )}
    </section>
  );
}
