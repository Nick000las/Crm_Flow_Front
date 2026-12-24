/**
 * @file Aba "Histórico" do drawer (`crm.atividades`): a timeline do lead, do mais recente para
 * o mais antigo. Com `crm.timeline`, chips por categoria (`?categorias=`). O back já tira os
 * campos que o papel não vê.
 */
import { useState } from 'react';
import { History } from 'lucide-react';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { EmptyState } from '@/components/empty-state';
import { LoadingState } from '@/components/loading-state';
import { AlturaNaTroca } from '@/components/motion/altura-na-troca';
import { ListaAnimada } from '@/components/motion/lista-animada';
import { Surge } from '@/components/motion/surge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useEsperou } from '@/hooks/use-esperou';
import { cn } from '@/lib/utils';
import { isAccessError } from '@/services/api';

import { TIPOS_EVENTO } from '../../constants';
import { useCategoriasHistorico, useHistorico } from '../../hooks/use-historico';
import { formatarInstante } from '../../lib/formatadores';
import { autorDoEvento, detalheDoEvento, itensDoEvento, tituloDoEvento } from '../../lib/historico';
import { MarcaAssistente } from '../marca-assistente';

const CHIP_CLASS =
  'rounded-md border px-2.5 py-1 text-xs outline-none transition-colors duration-(--motion-duration-fast) focus-visible:ring-2 focus-visible:ring-ring/50';

function Carregando() {
  return (
    <div className="grid gap-2" aria-busy="true">
      <LoadingState somenteLeitor label="Carregando histórico…" />
      {Array.from({ length: 4 }, (_, indice) => (
        <Skeleton className="h-10" key={indice} />
      ))}
    </div>
  );
}

function Chip({ ativo, onClick, children }) {
  return (
    <button
      aria-pressed={ativo}
      className={cn(
        CHIP_CLASS,
        ativo
          ? 'border-foreground bg-muted font-medium'
          : 'border-border text-muted-foreground hover:text-foreground',
      )}
      onClick={onClick}
      type="button"
    >
      {children}
    </button>
  );
}

/**
 * Filtro por categoria (`crm.timeline`): várias ao mesmo tempo (OU);
 * "Todas" limpa. Sem as categorias (flag desligada, erro), não aparece.
 */
function FiltroCategorias({ categorias, selecionadas, onChange }) {
  function alternar(chave) {
    const proximas = new Set(selecionadas);

    if (proximas.has(chave)) {
      proximas.delete(chave);
    } else {
      proximas.add(chave);
    }

    onChange(proximas);
  }

  return (
    <div aria-label="Filtrar histórico" className="flex flex-wrap gap-1.5" role="group">
      <Chip ativo={selecionadas.size === 0} onClick={() => onChange(new Set())}>
        Todas
      </Chip>
      {categorias.map((categoria) => (
        <Chip
          ativo={selecionadas.has(categoria.key)}
          key={categoria.key}
          onClick={() => alternar(categoria.key)}
        >
          {categoria.label}
        </Chip>
      ))}
    </div>
  );
}

/** Um lado do diff; vazio vira "vazio" em cinza. */
function Lado({ texto }) {
  return texto === null ? (
    <span className="text-muted-foreground">vazio</span>
  ) : (
    <span>{texto}</span>
  );
}

/**
 * Um evento da timeline: título ("Criado por Ana", "Arquivado"), data e
 * autor, a distribuição (no `criado`) e o diff ("Status: Novo → Ganho").
 */
function Evento({ evento, nomePorId, onAbrirResposta }) {
  const { titulo, comAutor } = tituloDoEvento(evento);
  const detalhe = detalheDoEvento(evento);
  const itens = itensDoEvento(evento, nomePorId);

  return (
    <li className="relative grid gap-1 pb-5 pl-5 last:pb-0" data-item-animado={evento.id}>
      <span
        aria-hidden="true"
        className="absolute top-1.5 -left-[4.5px] size-2 rounded-full bg-primary/80 ring-2 ring-background"
      />
      <p className="text-sm font-medium break-words">
        {comAutor && <MarcaAssistente autor={evento.autor} className="mr-1" />}
        {titulo}
      </p>
      <p className="text-xs text-muted-foreground">
        <time className="tabular-nums" dateTime={evento.criadoEm}>
          {formatarInstante(evento.criadoEm)}
        </time>
        {!comAutor && (
          <>
            {' · por '}
            <MarcaAssistente autor={evento.autor} /> {autorDoEvento(evento)}
          </>
        )}
      </p>
      {detalhe && <p className="text-sm text-muted-foreground">{detalhe}</p>}
      {onAbrirResposta &&
        evento.tipo === TIPOS_EVENTO.FORMULARIO_RESPONDIDO &&
        evento.detalhes?.respostaId && (
          <div>
            <Button
              className="h-auto px-0 text-sm"
              onClick={() => onAbrirResposta(evento.detalhes.respostaId)}
              type="button"
              variant="link"
            >
              Ver resposta
            </Button>
          </div>
        )}
      {itens.length > 0 && (
        <ul className="grid gap-0.5 text-sm">
          {itens.map((item, indice) => (
            <li className="break-words" key={`${item.chave}-${indice}`}>
              <span className="text-muted-foreground">{item.label}:</span>{' '}
              <Lado texto={item.antes} /> <span aria-hidden="true">→</span>
              <span className="sr-only">para</span> <Lado texto={item.depois} />
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

/**
 * Aba "Histórico" do drawer (`crm.atividades`): a timeline do lead, do mais
 * recente para o mais antigo. Com `crm.timeline`, chips por categoria
 * (`?categorias=`). O back já tira os campos que o papel não vê.
 *
 * @param {{
 *   leadId: string,
 *   nomePorId: Map<string, string>,
 *   onAbrirResposta?: (respostaId: string) => void,
 * }} props `onAbrirResposta` (com `crm.formularios`): o evento da resposta abre ela
 */
export function AbaHistorico({ leadId, nomePorId, onAbrirResposta }) {
  const [selecionadas, setSelecionadas] = useState(() => new Set());
  const categoriasQuery = useCategoriasHistorico();
  const categorias = categoriasQuery.data ?? [];
  // Na ordem do back: a mesma seleção dá sempre a mesma key.
  const filtro = categorias
    .filter((categoria) => selecionadas.has(categoria.key))
    .map((categoria) => categoria.key);
  const historico = useHistorico(leadId, filtro);

  // A aba já esmaece: só anima de novo o que chegou depois do esqueleto.
  const esperou = useEsperou(historico.isPending);

  if (isAccessError(historico.error)) {
    return <AcessoIndisponivel error={historico.error} />;
  }

  if (historico.isPending) {
    return <Carregando />;
  }

  const chips = categorias.length > 0 && (
    <FiltroCategorias
      categorias={categorias}
      onChange={setSelecionadas}
      selecionadas={selecionadas}
    />
  );

  if (historico.isError && !historico.data) {
    return (
      <div className="grid gap-3">
        {chips}
        <ApiErrorAlert error={historico.error} id="historico-erro" />
      </div>
    );
  }

  const eventos = historico.data.pages.flatMap((pagina) => pagina.itens);
  const carregandoFiltro = historico.isPlaceholderData;

  return (
    <div className={cn('flex flex-col gap-3', esperou && 'flow-aparece')}>
      <Surge gap={3} primeiro visivel={categorias.length > 0}>
        {chips}
      </Surge>
      <span className="sr-only" role="status">
        {carregandoFiltro ? 'Carregando histórico…' : ''}
      </span>

      <AlturaNaTroca chave={`${eventos.length} ${eventos[0]?.id} ${eventos.at(-1)?.id}`}>
        {eventos.length === 0 ? (
          filtro.length > 0 ? (
            <EmptyState
              description="Nenhum evento destas categorias neste lead."
              icon={History}
              title="Nenhum evento nestas categorias"
            >
              <Button onClick={() => setSelecionadas(new Set())} size="sm" variant="outline">
                Mostrar todos
              </Button>
            </EmptyState>
          ) : (
            <EmptyState
              description="As mudanças feitas no lead aparecem aqui."
              icon={History}
              title="Nenhum evento ainda"
            />
          )
        ) : (
          <ListaAnimada
            as="ol"
            aria-busy={carregandoFiltro}
            className={cn(
              'ml-1 border-l border-border pt-0.5 transition-opacity duration-(--motion-duration-standard)',
              carregandoFiltro && 'opacity-60',
            )}
            ordem={eventos.map((evento) => evento.id)}
          >
            {eventos.map((evento) => (
              <Evento
                evento={evento}
                key={evento.id}
                nomePorId={nomePorId}
                onAbrirResposta={onAbrirResposta}
              />
            ))}
          </ListaAnimada>
        )}
      </AlturaNaTroca>

      {/* Erro ao carregar a próxima página: o que já veio continua na tela. */}
      <Surge gap={3} visivel={historico.isFetchNextPageError}>
        <ApiErrorAlert
          error={historico.isFetchNextPageError ? historico.error : null}
          id="historico-mais-erro"
        />
      </Surge>

      <Surge gap={3} visivel={Boolean(historico.hasNextPage) && !carregandoFiltro}>
        <Button
          aria-busy={historico.isFetchingNextPage}
          disabled={historico.isFetchingNextPage}
          onClick={() => historico.fetchNextPage()}
          size="sm"
          variant="outline"
          loading={historico.isFetchingNextPage}
          loadingText="Carregando…"
        >
          {'Carregar mais'}
        </Button>
      </Surge>
    </div>
  );
}
