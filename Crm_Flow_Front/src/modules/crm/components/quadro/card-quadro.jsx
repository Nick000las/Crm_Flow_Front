/**
 * @file Um card do quadro comercial: abre a ficha, arrasta e tem o menu "Mover para…" (etapas
 * do funil e "Mover para outro funil…", S2-015). `restrito`: o back não descreveu o registro para
 * este papel, então não abre nem move. Quem decide se arrasta é o back (`podeMover`). Chegando por
 * "Ver no quadro" (S2-006, `state.cardEmDestaque`), o card fica em destaque, rola até a vista e
 * recebe o foco.
 */
import { useEffect, useState } from 'react';
import { useDraggable } from '@dnd-kit/core';
import { ArrowRightLeft, GripVertical, Shuffle, UserRound } from 'lucide-react';
import { useLocation, useSearchParams } from 'react-router-dom';

import { TextoCortado } from '@/components/texto-cortado';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

import { ROTULO_USUARIO_REMOVIDO } from '../../constants';
import { usePipelines } from '../../hooks/use-pipelines';
import { cardEmDestaque } from '../../lib/card-no-quadro';
import { CHAVE_RESPONSAVEL } from '../../lib/form-lead';
import { lerFunil } from '../../lib/negocios-url';
import { pipelinePrincipal } from '../../lib/pipelines';
import { funisDeDestino, textoDoCard } from '../../lib/quadro';
import { idCardDoQuadro } from '../../rotas';
import { SeloAlerta } from '../selo-alerta';
import { SeloEsfriando } from '../selo-esfriando';
import { MoverFunilDialog } from './mover-funil-dialog';

const SELOS = Object.freeze({
  ESFRIANDO: 'esfriando',
  ORIGEM_REABERTA: 'origem_reaberta',
  ALERTA_FORMULARIO: 'alerta_formulario',
});
const CAIXA =
  'grid gap-2.5 rounded-xl p-3.5 text-sm shadow-xs transition-[border-color,box-shadow,opacity,background-color] duration-(--motion-duration-fast) hover:border-border-strong hover:shadow-sm';

// No quadro, a coluna já é o status: repetir "Status: Novo" dentro da coluna "Novo" só ocupa espaço.
const CHAVE_STATUS = 'status';

const comTexto = (itens, campos, nomePorId) =>
  (itens ?? [])
    .filter((item) => item.chave !== CHAVE_STATUS)
    .map((item) => ({ item, texto: textoDoCard(item, campos, nomePorId) }))
    .filter(({ texto }) => texto);

/**
 * Um selo do card. O de alerta (FM5) traz só o nível mais grave que eu não vi,
 * nunca o texto. Tipo desconhecido não aparece.
 */
function Selo({ selo }) {
  switch (selo.tipo) {
    case SELOS.ORIGEM_REABERTA:
      return (
        <span className="inline-flex items-center rounded-md border border-border bg-muted/60 px-1.5 py-0.5 text-2xs font-medium text-muted-foreground">
          Venda reaberta
        </span>
      );
    case SELOS.ESFRIANDO:
      return <SeloEsfriando esfriandoDesde={selo.desde} />;
    case SELOS.ALERTA_FORMULARIO:
      return <SeloAlerta nivel={selo.nivel} prefixo="Alerta do formulário" />;
    default:
      return null;
  }
}

/**
 * Conteúdo do card, também usado no `DragOverlay`, onde não há botões.
 *
 * @param {{
 *   card: import('../../api/quadro.api').CardQuadro,
 *   campos: import('../../types').Campo[],
 *   nomePorId: Map<string, string>,
 *   titulo: import('react').ReactNode,
 * }} props
 */
function CorpoDoCard({ card, campos, nomePorId, titulo }) {
  const subtitulo = comTexto(card.subtitulo, campos, nomePorId);
  const destaques = comTexto(card.destaques, campos, nomePorId);
  const responsavelNoLayout = [...subtitulo, ...destaques].some(
    ({ item }) => item.chave === CHAVE_RESPONSAVEL,
  );
  const responsavel =
    card.responsavelId && !responsavelNoLayout
      ? (nomePorId.get(card.responsavelId) ?? ROTULO_USUARIO_REMOVIDO)
      : null;
  const selos = card.selos ?? [];

  return (
    <>
      {titulo}
      {card.tituloOportunidade && (
        <p className="break-words text-muted-foreground">{card.tituloOportunidade}</p>
      )}
      {subtitulo.map(({ item, texto }) => (
        <TextoCortado as="p" className="truncate text-xs text-muted-foreground" key={item.ref}>
          <span className="sr-only">{item.label}: </span>
          {texto}
        </TextoCortado>
      ))}
      {destaques.length > 0 && (
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2 gap-y-1 rounded-lg bg-muted/35 px-2.5 py-2 text-xs">
          {destaques.map(({ item, texto }) => (
            <div className="contents" key={item.ref}>
              <dt className="text-muted-foreground">{item.label}</dt>
              <TextoCortado
                as="dd"
                className="truncate text-right font-medium text-foreground tabular-nums"
              >
                {texto}
              </TextoCortado>
            </div>
          ))}
        </dl>
      )}
      {responsavel && (
        <p className="flex min-w-0 items-center gap-1.5 border-t border-border/60 pt-2 text-xs text-muted-foreground">
          <UserRound className="size-3.5 shrink-0 opacity-70" aria-hidden="true" />
          <TextoCortado className="truncate">{responsavel}</TextoCortado>
        </p>
      )}
      {selos.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {selos.map((selo) => (
            <Selo key={selo.tipo} selo={selo} />
          ))}
        </div>
      )}
    </>
  );
}

/** Cópia do card que acompanha o ponteiro, mantendo a largura real da coluna. */
export function CardArrastado({ card, campos, nomePorId }) {
  return (
    <Card
      layout="plain"
      className={cn(
        CAIXA,
        'w-[min(18.25rem,calc(100vw-4.75rem))] rotate-[0.75deg] cursor-grabbing select-none border-primary/50 bg-card shadow-md',
      )}
    >
      <CorpoDoCard
        campos={campos}
        card={card}
        nomePorId={nomePorId}
        titulo={<p className="font-semibold break-words text-foreground">{card.titulo}</p>}
      />
    </Card>
  );
}

/**
 * Alça de arraste (S2-014): o caminho do teclado (Espaço pega, setas escolhem o destino, inclusive
 * as faixas Ganhou e Perdeu) e do toque (`touch-none`: o dedo na alça arrasta, no resto do card
 * rola). Só ela ativa o arraste por teclado, para Enter no título seguir abrindo a ficha.
 */
function AlcaDoCard({ atributos, refDaAlca, titulo }) {
  return (
    <button
      {...atributos}
      aria-label={`Arrastar ${titulo}`}
      className={cn(
        buttonVariants({ variant: 'ghost', size: 'icon-sm' }),
        '-mt-1 shrink-0 cursor-grab touch-none text-muted-foreground active:cursor-grabbing [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:focus-visible:opacity-100',
      )}
      ref={refDaAlca}
      title="Arrastar"
      type="button"
    >
      <GripVertical aria-hidden="true" />
    </button>
  );
}

/**
 * Menu "Mover para…": o caminho do teclado e do toque, com os mesmos destinos
 * do arraste. `onOutroFunil` (S2-015) acrescenta "Mover para outro funil…".
 */
function MenuMover({ titulo, destinos, onMover, onOutroFunil }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Mover ${titulo}`}
        className={cn(
          buttonVariants({ variant: 'ghost', size: 'icon-sm' }),
          // Aparece no hover/foco em quem tem mouse; no toque fica sempre visível.
          '-mt-1 -mr-1 shrink-0 text-muted-foreground opacity-100 data-popup-open:opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:focus-visible:opacity-100',
        )}
        title="Mover para…"
      >
        <ArrowRightLeft aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        {destinos.map((coluna) => (
          <DropdownMenuItem key={coluna.ref} onClick={() => onMover(coluna)}>
            {coluna.nome}
          </DropdownMenuItem>
        ))}
        {onOutroFunil && (
          <>
            {destinos.length > 0 && <DropdownMenuSeparator />}
            <DropdownMenuItem onClick={onOutroFunil}>
              <Shuffle aria-hidden="true" />
              Mover para outro funil…
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * Um card. `restrito`: o back não descreveu o registro para este papel, então
 * não abre nem move. Quem decide se arrasta é o back (`podeMover`).
 *
 * @param {{
 *   card: import('../../api/quadro.api').CardQuadro,
 *   colunaRef: string,
 *   destinos: import('../../api/quadro.api').ColunaQuadro[],
 *   campos: import('../../types').Campo[],
 *   nomePorId: Map<string, string>,
 *   onAbrir: () => void,
 *   onMover: (coluna: import('../../api/quadro.api').ColunaQuadro) => void,
 *   realcado?: boolean,
 * }} props `realcado`: acabou de chegar nesta coluna; brilha uma vez
 */
export function CardQuadro({
  card,
  colunaRef,
  destinos,
  campos,
  nomePorId,
  onAbrir,
  onMover,
  realcado = false,
}) {
  const arrastavel = Boolean(card.podeMover) && !card.restrito;
  const { attributes, listeners, setActivatorNodeRef, setNodeRef, isDragging } = useDraggable({
    id: card.entidadeId,
    data: { card, colunaRef },
    disabled: !arrastavel,
  });
  // O quadro é o funil (`?pipeline=`, ou o principal se a URL não diz); a lista de funis já está no
  // cache da página.
  const [searchParams] = useSearchParams();
  const pipelinesQuery = usePipelines({ enabled: arrastavel });
  const quadroRef =
    lerFunil(searchParams) ?? pipelinePrincipal(pipelinesQuery.data ?? [])?.id ?? undefined;
  const [moverFunilAberto, setMoverFunilAberto] = useState(false);
  const destacado = cardEmDestaque(useLocation().state) === card.entidadeId;

  useEffect(() => {
    if (!destacado) {
      return;
    }

    // "Ver no quadro": o card que a pessoa veio buscar, centralizado e com o foco (o teclado segue
    // dali). Sem animação: respeita quem reduz movimento.
    const titulo = document.getElementById(idCardDoQuadro(card.entidadeId));

    titulo?.scrollIntoView({ block: 'center', inline: 'center' });
    titulo?.focus({ preventScroll: true });
  }, [destacado, card.entidadeId]);

  const temOutroFunil =
    arrastavel && Boolean(quadroRef) && funisDeDestino(pipelinesQuery.data, quadroRef).length > 0;

  if (card.restrito) {
    return (
      <Card
        as="li"
        className={cn(CAIXA, 'text-muted-foreground')}
        data-item-animado={card.entidadeId}
        layout="plain"
      >
        Registro restrito
      </Card>
    );
  }

  return (
    <>
      <CardArrastavel
        arrastavel={arrastavel}
        campos={campos}
        card={card}
        destacado={destacado}
        destinos={destinos}
        atributosDaAlca={attributes}
        refDaAlca={setActivatorNodeRef}
        isDragging={isDragging}
        listeners={listeners}
        nomePorId={nomePorId}
        onAbrir={onAbrir}
        onMover={onMover}
        onOutroFunil={temOutroFunil ? () => setMoverFunilAberto(true) : undefined}
        realcado={realcado}
        setNodeRef={setNodeRef}
      />
      {/* Fora do `li`: clique e ponteiro no diálogo não abrem a ficha nem começam um arraste. */}
      {temOutroFunil && (
        <MoverFunilDialog
          aberto={moverFunilAberto}
          card={card}
          colunaRef={colunaRef}
          onOpenChange={setMoverFunilAberto}
          quadroRef={quadroRef}
        />
      )}
    </>
  );
}

/** O `li` do card, com o arraste, o clique que abre a ficha e o menu "Mover para…". */
function CardArrastavel({
  card,
  campos,
  nomePorId,
  destinos,
  arrastavel,
  destacado,
  atributosDaAlca,
  refDaAlca,
  isDragging,
  listeners,
  setNodeRef,
  onAbrir,
  onMover,
  onOutroFunil,
  realcado,
}) {
  return (
    <Card
      as="li"
      layout="plain"
      {...listeners}
      data-item-animado={card.entidadeId}
      aria-current={destacado ? 'true' : undefined}
      className={cn(
        CAIXA,
        'group',
        arrastavel ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer',
        destacado && 'border-primary/60 ring-2 ring-primary/40',
        realcado && 'flow-destaque',
        isDragging &&
          'select-none border-dashed border-primary/60 bg-primary/[0.03] opacity-35 shadow-none',
      )}
      onClick={(event) => {
        if (
          event.target instanceof Element &&
          event.target.closest('button, a, input, [role="menuitem"]')
        ) {
          return;
        }

        onAbrir();
      }}
      ref={setNodeRef}
    >
      <CorpoDoCard
        campos={campos}
        card={card}
        nomePorId={nomePorId}
        titulo={
          <div className="flex items-start justify-between gap-1">
            <button
              className="min-w-0 flex-1 cursor-pointer text-left text-sm font-semibold leading-snug break-words text-foreground outline-none transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/50"
              id={idCardDoQuadro(card.entidadeId)}
              onClick={onAbrir}
              type="button"
            >
              {card.titulo}
            </button>
            {arrastavel && (
              <AlcaDoCard atributos={atributosDaAlca} refDaAlca={refDaAlca} titulo={card.titulo} />
            )}
            {arrastavel && (destinos.length > 0 || onOutroFunil) && (
              <MenuMover
                destinos={destinos}
                onMover={onMover}
                onOutroFunil={onOutroFunil}
                titulo={card.titulo}
              />
            )}
          </div>
        }
      />
    </Card>
  );
}
