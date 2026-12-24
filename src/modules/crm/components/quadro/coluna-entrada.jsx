/**
 * @file Coluna Entrada do quadro (S2-016): a primeira etapa do funil, de triagem. Cada negócio tem
 * "Aceitar" (vai para a próxima etapa aberta) e "Descartar" (arquiva, com confirmação). Não recebe
 * cards por arraste: negócio só entra aqui por bot, WhatsApp ou API.
 */
import { useState } from 'react';
import { useDroppable } from '@dnd-kit/core';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { ListaAnimada } from '@/components/motion/lista-animada';
import { ModalPresence } from '@/components/motion/modal-presence';
import { Presenca } from '@/components/motion/presenca';
import { Surge } from '@/components/motion/surge';
import { TextoCortado } from '@/components/texto-cortado';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useEsperou } from '@/hooks/use-esperou';
import { useVisivelUmaVez } from '@/hooks/use-visivel-uma-vez';
import { cn } from '@/lib/utils';

import { useDescartarDaEntrada } from '../../hooks/use-entrada-do-quadro';
import { useCardsDaColuna, useResumoDaColuna } from '../../hooks/use-quadro';
import {
  avisoDeDescarte,
  colunaDeAceite,
  DESCRICAO_DO_DESCARTE,
  TEXTOS_DA_ENTRADA,
  tituloDoDescarte,
} from '../../lib/entrada-do-quadro';
import { cardsDasPaginas, colunasDeDestino } from '../../lib/quadro';
import { CardQuadro } from './card-quadro';

/**
 * @param {{
 *   quadroRef: string,
 *   pipeline: import('../../api/pipelines.api').Pipeline,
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
 *   onAviso: (texto: string) => void,
 *   ehRealcado: (card: import('../../api/quadro.api').CardQuadro) => boolean,
 * }} props `onMover` é o mover do quadro: "Aceitar" passa por ele (campos obrigatórios, avisos);
 *   `ehRealcado` = o card acabou de chegar nesta coluna
 */
export function ColunaEntrada({
  quadroRef,
  pipeline,
  coluna,
  colunas,
  campos,
  nomePorId,
  consulta,
  onAbrir,
  onMover,
  onAviso,
  ehRealcado,
}) {
  const { node, setNodeRef } = useDroppable({ id: coluna.ref, data: { coluna }, disabled: true });
  const visivel = useVisivelUmaVez(node);
  const cardsQuery = useCardsDaColuna(quadroRef, coluna.ref, consulta, visivel);
  const resumoQuery = useResumoDaColuna(quadroRef, coluna.ref, consulta, visivel);
  const descartar = useDescartarDaEntrada(quadroRef, coluna.ref);
  const [descartando, setDescartando] = useState(null);
  const cards = cardsDasPaginas(cardsQuery.data);
  // Card em cache fica com a entrada do quadro; só esmaece o que veio depois do esqueleto.
  const esperou = useEsperou(cardsQuery.isPending);
  const destinos = colunasDeDestino(colunas, coluna.ref);
  const destinoDoAceite = colunaDeAceite(pipeline, colunas);
  const total = resumoQuery.data?.total;

  return (
    <section
      aria-label={coluna.nome}
      className="flex w-[min(20rem,calc(100vw-3rem))] shrink-0 flex-col rounded-xl border border-dashed border-primary/40 bg-surface p-3.5"
      data-tour="crm-pipeline-entrada"
      ref={setNodeRef}
    >
      <header className="mb-3 shrink-0 space-y-1 border-b border-border/60 pb-3">
        <div className="flex items-center justify-between gap-2">
          <TextoCortado
            as="h2"
            className="truncate text-sm font-semibold tracking-tight text-foreground"
          >
            {coluna.nome}
          </TextoCortado>
          {total !== undefined && (
            <span className="inline-flex shrink-0 items-center rounded-full bg-muted px-2 py-0.5 text-2xs font-medium text-muted-foreground tabular-nums">
              {total}
            </span>
          )}
        </div>
        <p className="text-xs text-muted-foreground">Novos negócios para triar</p>
      </header>

      <Surge gap={0} visivel={Boolean(descartar.error)}>
        <ApiErrorAlert
          className="mb-3"
          error={descartar.error}
          id="quadro-entrada-descartar-erro"
          title="Não foi possível descartar"
        />
      </Surge>

      <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto pr-0.5 pb-3">
        {cardsQuery.isPending ? (
          <div className="grid gap-2.5" aria-busy="true">
            <span className="sr-only" role="status">
              Carregando negócios de {coluna.nome}…
            </span>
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
              <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-border/70 bg-background/30 px-3 py-8 text-center text-xs text-muted-foreground">
                {consulta?.filtros ? 'Nenhum negócio neste filtro.' : TEXTOS_DA_ENTRADA.VAZIA}
              </div>
            ) : (
              <ListaAnimada
                className="flex flex-col gap-2.5"
                ordem={cards.map((card) => card.entidadeId)}
                subir={false}
              >
                {cards.map((card) => (
                  <li
                    className="grid gap-1.5"
                    data-item-animado={card.entidadeId}
                    key={card.entidadeId}
                  >
                    <ul className="contents">
                      <CardQuadro
                        campos={campos}
                        card={card}
                        colunaRef={coluna.ref}
                        destinos={destinos}
                        nomePorId={nomePorId}
                        onAbrir={() => onAbrir(card)}
                        onMover={(para) => onMover(card, coluna.ref, para)}
                        realcado={ehRealcado(card)}
                      />
                    </ul>
                    {card.podeMover && !card.restrito && (
                      <div className="flex gap-2">
                        <Button
                          className="flex-1"
                          aria-label={`${TEXTOS_DA_ENTRADA.ACEITAR} ${card.titulo}`}
                          disabled={!destinoDoAceite}
                          onClick={() => onMover(card, coluna.ref, destinoDoAceite)}
                          size="xs"
                          title={destinoDoAceite ? undefined : TEXTOS_DA_ENTRADA.SEM_PROXIMA}
                          type="button"
                        >
                          {TEXTOS_DA_ENTRADA.ACEITAR}
                        </Button>
                        <Button
                          aria-label={`${TEXTOS_DA_ENTRADA.DESCARTAR} ${card.titulo}`}
                          className="flex-1"
                          onClick={() => {
                            descartar.reset();
                            setDescartando(card);
                          }}
                          size="xs"
                          type="button"
                          variant="outline"
                        >
                          {TEXTOS_DA_ENTRADA.DESCARTAR}
                        </Button>
                      </div>
                    )}
                  </li>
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
            loading={cardsQuery.isFetchingNextPage}
            loadingText="Carregando…"
            onClick={() => cardsQuery.fetchNextPage()}
            size="xs"
            type="button"
            variant="outline"
          >
            Carregar mais
          </Button>
        </Presenca>
      </div>

      <ModalPresence>
        {descartando && (
          <ConfirmationDialog
            confirmLabel="Descartar"
            description={DESCRICAO_DO_DESCARTE}
            onClose={() => setDescartando(null)}
            onConfirm={async () => {
              await descartar.mutateAsync(descartando);
              onAviso(avisoDeDescarte(descartando.titulo));
            }}
            pendingLabel="Descartando…"
            title={tituloDoDescarte(descartando.titulo)}
          />
        )}
      </ModalPresence>
    </section>
  );
}
