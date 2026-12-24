/**
 * @file Central de notificações do shell (core, sem flag): gatilho com contador de não lidas,
 * lista paginada com ícones semânticos por tipo/módulo, atualização manual e "Marcar todas".
 */
import { useState } from 'react';
import {
  ArrowRightLeft,
  ArrowUpRight,
  AtSign,
  Ban,
  Bell,
  BellOff,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  Flame,
  Gauge,
  Headphones,
  MessageSquare,
  OctagonAlert,
  RefreshCw,
  ShieldAlert,
  TriangleAlert,
  UserCheck,
} from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { VazioOuLista } from '@/components/motion/lista-que-abre';
import { Presenca } from '@/components/motion/presenca';
import { ItemRecolhivel, ListaRecolhivel, Recolhivel } from '@/components/motion/recolhivel';
import { TextoCortado } from '@/components/texto-cortado';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from '@/components/ui/popover';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useNavegarComGuarda } from '@/hooks/use-navegar-com-guarda';
import { cn } from '@/lib/utils';
import { formatarInstante } from '@/modules/crm/lib/formatadores';

import {
  useMarcarComoLida,
  useMarcarTodasComoLidas,
  useNotificacoes,
} from '../hooks/use-notificacoes';
import {
  aparenciaDaNotificacao,
  destinoDaNotificacao,
  rotuloDoModuloNotificacao,
  rotuloDoSino,
  TAMANHO_NOTIFICACOES,
  textoDoContador,
  totalDePaginasNotificacoes,
} from '../lib/notificacoes';
import { TEXTOS_NOTIFICACAO } from '../lib/notificacoes-textos';

const PRIMEIRA_PAGINA = 1;

const DEFAULT_TRIGGER_CLASS =
  'alvo-de-toque inline-grid size-8 place-items-center rounded-md text-muted-foreground outline-none transition-colors duration-(--motion-duration-fast) hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50';

/** Ícone e superfície semântica por aparência (`aparenciaDaNotificacao`). */
const VISUAL_DA_APARENCIA = Object.freeze({
  aviso: {
    icone: TriangleAlert,
    caixa: 'border-warning/30 bg-warning/10 text-warning',
  },
  uso: {
    icone: Gauge,
    caixa: 'border-info/30 bg-info/10 text-info',
  },
  limite: {
    icone: OctagonAlert,
    caixa: 'border-destructive/30 bg-destructive/10 text-destructive',
  },
  pendencia: {
    icone: ShieldAlert,
    caixa: 'border-warning/30 bg-warning/10 text-warning',
  },
  atribuicao: {
    icone: UserCheck,
    caixa: 'border-primary/30 bg-primary/10 text-primary',
  },
  movimento: {
    icone: ArrowRightLeft,
    caixa: 'border-info/30 bg-info/10 text-info',
  },
  bloqueio: {
    icone: Ban,
    caixa: 'border-destructive/30 bg-destructive/10 text-destructive',
  },
  comentario: {
    icone: MessageSquare,
    caixa: 'border-info/30 bg-info/10 text-info',
  },
  mencao: {
    icone: AtSign,
    caixa: 'border-primary/30 bg-primary/10 text-primary',
  },
  lembrete: {
    icone: Clock,
    caixa: 'border-warning/30 bg-warning/10 text-warning',
  },
  atendimento: {
    icone: Headphones,
    caixa: 'border-success/30 bg-success/10 text-success',
  },
  lead: {
    icone: Flame,
    caixa: 'border-success/30 bg-success/10 text-success',
  },
  revisao: {
    icone: ClipboardList,
    caixa: 'border-warning/30 bg-warning/10 text-warning',
  },
});

function Carregando() {
  return (
    <div aria-busy="true" className="divide-y divide-border/60">
      <span className="sr-only" role="status">
        Carregando notificações…
      </span>
      {Array.from({ length: 3 }, (_, indice) => (
        <div className="flex items-start gap-3 px-4 py-3.5" key={indice}>
          <Skeleton className="size-8 shrink-0 rounded-lg" />
          <div className="grid min-w-0 flex-1 gap-2">
            <Skeleton className="h-3.5 w-3/4" />
            <Skeleton className="h-3 w-full" />
            <div className="flex items-center gap-2 pt-0.5">
              <Skeleton className="h-4 w-14 rounded" />
              <Skeleton className="h-3 w-20" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/** Uma notificação: linha inteira clicável — marca como lida e navega quando há destino. */
function ItemNotificacao({ notificacao, onAbrir, onMarcarLida }) {
  const naoLida = !notificacao.lida_em;
  const aparencia = aparenciaDaNotificacao(notificacao);
  const visual = aparencia ? VISUAL_DA_APARENCIA[aparencia] : null;
  const Icone = visual?.icone ?? Bell;
  const aviso = aparencia === 'aviso';
  const destino = destinoDaNotificacao(notificacao);
  const moduloRotulo = rotuloDoModuloNotificacao(notificacao.modulo);

  return (
    <ItemRecolhivel as="li">
      <div className="group/item relative flex items-stretch border-t border-border/60">
        <button
          className={cn(
            'group relative flex w-full cursor-pointer items-start gap-3 py-3 pr-10 pl-4 text-left outline-none transition-colors duration-(--motion-duration-fast)',
            'hover:bg-accent/65 focus-visible:bg-accent/65 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
            naoLida && 'bg-primary/[0.045] dark:bg-primary/[0.07]',
          )}
          onClick={() => onAbrir(notificacao)}
          type="button"
        >
          <Presenca
            aria-hidden="true"
            as="span"
            className="absolute inset-y-2.5 left-0 w-0.5 rounded-r-full bg-primary"
            deslocar={false}
            visivel={naoLida}
          />

          <span
            aria-hidden="true"
            className={cn(
              'mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg border transition-colors',
              visual
                ? visual.caixa
                : naoLida
                  ? 'border-primary/25 bg-primary/10 text-primary'
                  : 'border-border bg-surface text-muted-foreground',
            )}
          >
            <Icone className="size-4" />
          </span>

          <div className="grid min-w-0 flex-1 gap-1">
            <div className="flex items-start justify-between gap-2">
              <span
                className={cn(
                  'text-sm leading-snug break-words',
                  naoLida ? 'font-semibold text-foreground' : 'font-medium text-foreground/80',
                )}
              >
                {naoLida && <span className="sr-only">Não lida: </span>}
                {aviso && <span className="sr-only">{TEXTOS_NOTIFICACAO.prefixoAviso}</span>}
                {notificacao.titulo}
              </span>
              <Presenca
                aria-hidden="true"
                as="span"
                className="mt-1.5 size-2 shrink-0 rounded-full bg-primary shadow-2xs"
                deslocar={false}
                visivel={naoLida}
              />
            </div>

            {notificacao.corpo && (
              <span className="text-xs leading-relaxed text-muted-foreground break-words">
                {notificacao.corpo}
              </span>
            )}

            <div className="mt-0.5 flex items-center justify-between gap-2 text-2xs text-muted-foreground">
              <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                {moduloRotulo && (
                  <span className="inline-flex items-center rounded border border-border/80 bg-surface px-1.5 py-px text-2xs font-medium text-muted-foreground">
                    {moduloRotulo}
                  </span>
                )}
                <time className="tabular-nums" dateTime={notificacao.created_at}>
                  {formatarInstante(notificacao.created_at)}
                </time>
              </div>

              {destino && (
                <ArrowUpRight
                  aria-hidden="true"
                  className="size-3.5 shrink-0 text-muted-foreground/75 opacity-0 transition-[opacity,translate,color] duration-(--motion-duration-fast) group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground group-hover:opacity-100 group-focus-visible:opacity-100"
                />
              )}
            </div>
          </div>
        </button>
        <Presenca
          as="span"
          className="absolute top-2.5 right-2"
          deslocar={false}
          visivel={Boolean(naoLida && onMarcarLida)}
        >
          <Button
            type="button"
            size="icon-xs"
            variant="ghost"
            aria-label={`Marcar "${notificacao.titulo}" como lida`}
            title="Marcar como lida"
            onClick={() => onMarcarLida(notificacao.id)}
            className="text-muted-foreground opacity-0 transition-opacity group-hover/item:opacity-100 focus-visible:opacity-100 hover:text-foreground"
          >
            <Check className="size-3.5" aria-hidden="true" />
          </Button>
        </Presenca>
      </div>
    </ItemRecolhivel>
  );
}

/**
 * Sino do shell (core, sem flag): contador de não lidas, lista paginada e
 * "Marcar todas como lidas". Clicar numa notificação marca como lida e
 * navega para o destino dela (`destinoDaNotificacao`).
 *
 * @param {{ triggerClassName?: string, side?: 'right' | 'bottom', onNavigate?: () => void }} props
 */
export function SinoNotificacoes({ triggerClassName, side = 'right', onNavigate, label }) {
  const navigate = useNavegarComGuarda();
  const [aberto, setAberto] = useState(false);
  const [pagina, setPagina] = useState(PRIMEIRA_PAGINA);
  const query = useNotificacoes(pagina);
  const marcarLida = useMarcarComoLida();
  const marcarTodas = useMarcarTodasComoLidas();

  const dados = query.data;
  const naoLidas = dados?.naoLidas ?? 0;
  const totalItens = dados?.total ?? 0;
  const totalNaPagina = dados?.itens.length ?? 0;
  const contador = textoDoContador(naoLidas);
  const totalPaginas = totalDePaginasNotificacoes(dados?.total, TAMANHO_NOTIFICACOES);
  const rotulo = rotuloDoSino(naoLidas);
  const erroMutacao = marcarTodas.error ?? marcarLida.error;
  const noRail = Boolean(triggerClassName);
  const tooltipSide = side === 'bottom' ? 'bottom' : 'right';

  function handleOpenChange(proximo) {
    setAberto(proximo);

    if (proximo) {
      setPagina(PRIMEIRA_PAGINA);
      marcarTodas.reset();
      marcarLida.reset();
      query.refetch();
    }
  }

  function abrir(notificacao) {
    if (!notificacao.lida_em) {
      marcarLida.mutate(notificacao.id);
    }

    const destino = destinoDaNotificacao(notificacao);

    if (destino) {
      setAberto(false);
      onNavigate?.();
      navigate(destino);
    }
  }

  return (
    <Popover onOpenChange={handleOpenChange} open={aberto}>
      <Tooltip>
        <TooltipTrigger
          render={
            <PopoverTrigger
              aria-label={label ? undefined : rotulo}
              className={cn(
                'relative cursor-pointer',
                triggerClassName || DEFAULT_TRIGGER_CLASS,
                aberto &&
                  (noRail
                    ? 'bg-sidebar-accent text-sidebar-foreground'
                    : 'bg-muted text-foreground'),
              )}
            >
              <span className="relative inline-flex shrink-0">
                <Bell aria-hidden="true" className={noRail ? 'size-4' : 'size-4.5'} />
                {!label && (
                  <Presenca
                    aria-hidden="true"
                    as="span"
                    className={cn(
                      'absolute -top-2 -right-2 inline-grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-2xs leading-none font-semibold text-primary-foreground ring-2 tabular-nums shadow-xs',
                      noRail ? 'ring-sidebar' : 'ring-surface',
                    )}
                    deslocar={false}
                    visivel={Boolean(contador)}
                  >
                    {contador}
                  </Presenca>
                )}
              </span>
              <Presenca
                as="span"
                className="flex min-w-0"
                deslocar={false}
                visivel={Boolean(label)}
              >
                <TextoCortado className="truncate">{label}</TextoCortado>
              </Presenca>
              {label && (
                <Presenca
                  as="span"
                  className="ml-auto inline-grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1.5 text-2xs leading-none font-semibold text-primary-foreground tabular-nums"
                  deslocar={false}
                  visivel={Boolean(contador)}
                >
                  {contador}
                  <span className="sr-only">{naoLidas === 1 ? ' não lida' : ' não lidas'}</span>
                </Presenca>
              )}
            </PopoverTrigger>
          }
        />
        {/* Com rótulo visível, o tooltip só repetiria o texto. */}
        {!label && <TooltipContent side={tooltipSide}>Notificações</TooltipContent>}
      </Tooltip>

      <PopoverContent
        align="end"
        className="w-[min(25rem,calc(100vw-1.5rem))] gap-0 overflow-hidden rounded-xl border border-border bg-popover p-0 shadow-lg ring-0"
        side={side}
        sideOffset={side === 'bottom' ? 8 : 12}
      >
        <header className="flex items-center justify-between gap-2 border-b border-border/80 bg-surface/60 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2">
            <PopoverTitle className="text-sm font-semibold tracking-tight text-foreground">
              Notificações
            </PopoverTitle>
            <Presenca as="span" className="inline-flex" deslocar={false} visivel={naoLidas > 0}>
              <Badge className="h-5 px-1.5 text-2xs font-medium tabular-nums" variant="secondary">
                {naoLidas} {naoLidas === 1 ? 'não lida' : 'não lidas'}
              </Badge>
            </Presenca>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <Button
              aria-label="Marcar todas como lidas"
              className="text-muted-foreground hover:text-foreground"
              disabled={naoLidas === 0 || marcarTodas.isPending}
              loading={marcarTodas.isPending}
              loadingText="Marcando…"
              onClick={() => marcarTodas.mutate()}
              size="xs"
              type="button"
              variant="ghost"
            >
              <CheckCheck aria-hidden="true" className="size-3.5" />
              <span>Marcar todas</span>
            </Button>
            <Button
              aria-label="Atualizar notificações"
              className="text-muted-foreground hover:text-foreground"
              disabled={query.isFetching}
              onClick={() => query.refetch()}
              size="icon-xs"
              title="Atualizar notificações"
              type="button"
              variant="ghost"
            >
              <RefreshCw
                aria-hidden="true"
                className={cn(
                  'size-3.5',
                  query.isFetching && !query.isPending && 'motion-safe:animate-spin',
                )}
              />
            </Button>
          </div>
        </header>

        {query.isPending ? (
          <Carregando />
        ) : query.error ? (
          <div className="grid justify-items-start gap-3 p-4">
            <ApiErrorAlert
              className="w-full"
              error={query.error}
              id="notificacoes-erro"
              title="Não foi possível carregar"
            />
            <Button onClick={() => query.refetch()} size="sm" type="button" variant="outline">
              Tentar novamente
            </Button>
          </div>
        ) : (
          <VazioOuLista
            vazio={dados.itens.length === 0}
            aviso={
              <div className="grid justify-items-center gap-2 px-6 py-10 text-center">
                <span className="theme-empty-icon grid size-10 place-items-center rounded-xl border border-border bg-surface text-muted-foreground">
                  <BellOff aria-hidden="true" className="size-4.5" />
                </span>
                <p className="text-sm font-medium text-foreground">Tudo em dia</p>
                <p className="max-w-[16rem] text-xs leading-relaxed text-muted-foreground">
                  Nenhuma notificação por enquanto. Novos avisos aparecerão aqui.
                </p>
              </div>
            }
          >
            <ul
              // Página nova é lista nova: volta ao topo e esmaece.
              key={dados.pagina}
              aria-busy={query.isPlaceholderData}
              aria-label="Notificações"
              className={cn(
                // A margem esconde a divisória da primeira linha: cada uma leva a sua, para fechar junto.
                'flow-aparece -mt-px max-h-[min(25rem,60dvh)] overflow-y-auto overscroll-contain transition-opacity duration-(--motion-duration-fast)',
                query.isPlaceholderData && 'opacity-60',
              )}
            >
              <ListaRecolhivel ids={dados.itens.map(({ id }) => String(id))}>
                {dados.itens.map((notificacao) => (
                  <ItemNotificacao
                    key={notificacao.id}
                    notificacao={notificacao}
                    onAbrir={abrir}
                    onMarcarLida={(id) => marcarLida.mutate(id)}
                  />
                ))}
              </ListaRecolhivel>
            </ul>
          </VazioOuLista>
        )}

        <Recolhivel aberto={Boolean(erroMutacao)}>
          <div className="border-t border-border/80 px-3 py-2">
            <ApiErrorAlert error={erroMutacao} id="notificacoes-marcar-erro" />
          </div>
        </Recolhivel>

        <Recolhivel aberto={totalNaPagina > 0}>
          <footer className="flex items-center justify-between gap-2 border-t border-border/80 bg-surface/40 px-4 py-2">
            <span className="text-2xs text-muted-foreground tabular-nums">
              {totalPaginas > 1
                ? `Página ${pagina} de ${totalPaginas}`
                : `${totalItens} ${totalItens === 1 ? 'notificação' : 'notificações'}`}
            </span>

            {totalPaginas > 1 && (
              <nav aria-label="Páginas de notificações" className="flex items-center gap-1">
                <Button
                  aria-label="Página anterior"
                  disabled={pagina <= PRIMEIRA_PAGINA}
                  onClick={() => setPagina((atual) => atual - 1)}
                  size="icon-xs"
                  type="button"
                  variant="outline"
                >
                  <ChevronLeft aria-hidden="true" />
                </Button>
                <Button
                  aria-label="Próxima página"
                  disabled={pagina >= totalPaginas}
                  onClick={() => setPagina((atual) => atual + 1)}
                  size="icon-xs"
                  type="button"
                  variant="outline"
                >
                  <ChevronRight aria-hidden="true" />
                </Button>
              </nav>
            )}
          </footer>
        </Recolhivel>
      </PopoverContent>
    </Popover>
  );
}
