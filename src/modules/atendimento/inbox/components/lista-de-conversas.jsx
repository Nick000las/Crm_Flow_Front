/**
 * @file Coluna da lista de conversas do inbox: itens com nome, prévia, hora e tiques; rolagem
 * infinita para baixo e estados de carregando, vazio e erro.
 */
import { useEffect, useRef, useState } from 'react';
import { MessagesSquare, Search } from 'lucide-react';
import { Link } from 'react-router-dom';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { EmptyState } from '@/components/empty-state';
import { ListaAnimada } from '@/components/motion/lista-animada';
import { StatusToast } from '@/components/status-toast';
import { TextoCortado } from '@/components/texto-cortado';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

import { ORIGENS_DA_BUSCA, STATUS_DA_CONVERSA } from '../constants';
import { useAoAparecer } from '../hooks/use-ao-aparecer';
import { useVistas } from '../hooks/use-avisos-do-inbox';
import { useBuscaDaLista } from '../hooks/use-busca-da-lista';
import { useFiltroDaLista } from '../hooks/use-filtro-da-lista';
import { useFiltroPorEtiqueta } from '../hooks/use-filtro-por-etiqueta';
import { useFiltroPorFila } from '../hooks/use-filtro-por-fila';
import { useConversas } from '../hooks/use-inbox';
import { ehNaoLida } from '../lib/avisos';
import { acertoDaConversa } from '../lib/busca';
import { TEXTOS_BUSCA as TB } from '../lib/busca-textos';
import { chaveDasEtiquetas, etiquetasDaLinha } from '../lib/etiquetas';
import { TEXTOS_ETIQUETAS as TE } from '../lib/etiquetas-textos';
import { linkDaConversa } from '../lib/filtros';
import {
  conversasEmOrdem,
  nomeDaConversa,
  quandoNaLista,
  resumoDaUltima,
  tiqueDaMensagem,
} from '../lib/inbox';
import { TEXTOS_INBOX as T } from '../lib/inbox-textos';
import { BuscaDaLista } from './busca-da-lista';
import { EspacoDosFiltros } from './espacos-reservados';
import { EtiquetaChip } from './etiqueta-chip';
import { SeloDoSla } from './selo-do-sla';
import { TiqueDeEntrega } from './tique-de-entrega';
import { VendaDaConversa } from './venda-da-conversa';

const ITENS_DO_ESQUELETO = 6;
/** Etiquetas visíveis na linha da lista; as outras viram "+N". */
const ETIQUETAS_NA_LINHA = 3;

function EsqueletoDaLista() {
  return (
    <div aria-busy="true" className="grid gap-1 p-2" role="status">
      <span className="sr-only">{T.carregandoConversas}</span>
      {Array.from({ length: ITENS_DO_ESQUELETO }, (_, indice) => (
        <div key={indice} className="flex items-center gap-3 rounded-lg px-2 py-2.5">
          <Skeleton className="size-9 rounded-full" />
          <div className="grid flex-1 gap-1.5">
            <Skeleton className="h-3.5 w-2/3" />
            <Skeleton className="h-3 w-5/6" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Iniciais do nome para o avatar (até duas letras). @param {string} nome */
function iniciais(nome) {
  const partes = nome
    .replace(/[^\p{L}\s]/gu, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (partes.length === 0) {
    return '#';
  }

  return (partes[0][0] + (partes.length > 1 ? partes[partes.length - 1][0] : '')).toUpperCase();
}

/**
 * O trecho do acerto da busca (S2-G04): segmentos desenhados como texto (nunca HTML); o destaque
 * é um `<mark>`. Fora da mensagem, diz de onde veio o acerto.
 *
 * @param {{ acerto: { origem: string, segmentos: { texto: string, destaque: boolean }[] } }} props
 */
function TrechoDaBusca({ acerto }) {
  const origem = TB.origem[acerto.origem];

  return (
    <TextoCortado className="truncate" data-busca-origem={acerto.origem}>
      {origem && acerto.origem !== ORIGENS_DA_BUSCA.MENSAGEM && (
        <span className="mr-1 font-medium">{origem}:</span>
      )}
      {acerto.segmentos.map((segmento, indice) =>
        segmento.destaque ? (
          <mark key={indice} className="rounded-sm bg-primary/20 px-0.5 text-foreground">
            {segmento.texto}
          </mark>
        ) : (
          <span key={indice}>{segmento.texto}</span>
        ),
      )}
    </TextoCortado>
  );
}

/**
 * O link leva o filtro da lista junto (a abertura de uma conversa não tira o chip marcado).
 *
 * @param {{
 *   conversa: import('../api/inbox.api').Conversa,
 *   aberta: boolean,
 *   filtro: string | null,
 *   etiquetas: { ids: string[], modo: string },
 *   busca: string | null,
 *   fila: string | null,
 *   aoFalharTroca?: (erro: unknown) => void,
 * }} props
 */
function ItemDaConversa({ conversa, aberta, filtro, etiquetas, busca, fila, aoFalharTroca }) {
  const nome = nomeDaConversa(conversa);
  const ultima = conversa.ultimaMensagem;
  const tique = ultima ? tiqueDaMensagem(ultima) : null;
  const encerrada = conversa.status !== STATUS_DA_CONVERSA.ABERTA;
  const venda = conversa.pessoa && conversa.oportunidade ? conversa.oportunidade : null;
  const linkRef = useRef(null);
  const acerto = acertoDaConversa(conversa);
  const vistas = useVistas();
  const naoLida = !aberta && ehNaoLida(conversa, vistas);
  const esperando = !encerrada && Boolean(conversa.transbordo);
  const paraAprovar = !encerrada && Boolean(conversa.rascunhoPendenteId);
  const { visiveis, resto } = etiquetasDaLinha(conversa.etiquetas ?? [], ETIQUETAS_NA_LINHA);

  // J e K trazem a conversa aberta para a vista da lista.
  useEffect(() => {
    if (aberta) {
      linkRef.current?.scrollIntoView?.({ block: 'nearest' });
    }
  }, [aberta]);

  return (
    <li
      className={cn(
        'relative min-w-0 rounded-lg transition-colors',
        aberta ? 'bg-accent text-accent-foreground' : 'hover:bg-accent/60',
      )}
      data-item-animado={conversa.id}
    >
      <Link
        aria-current={aberta ? 'page' : undefined}
        ref={linkRef}
        className="flex min-h-14 items-center gap-3 rounded-lg px-2.5 py-2 outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:ring-3 focus-visible:ring-ring/40"
        data-conversa-id={conversa.id}
        to={linkDaConversa(conversa.id, filtro, etiquetas, busca, fila)}
      >
        <span
          aria-hidden="true"
          className="flex size-9 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-xs font-semibold text-muted-foreground"
        >
          {iniciais(nome)}
        </span>
        <span className="grid min-w-0 flex-1 gap-0.5">
          <span className="flex min-w-0 items-baseline justify-between gap-2">
            <TextoCortado
              className={cn(
                'truncate text-sm text-foreground',
                naoLida ? 'font-bold' : 'font-medium',
              )}
            >
              {nome}
            </TextoCortado>
            <span className="flex shrink-0 items-center gap-1.5 text-2xs text-muted-foreground tabular-nums">
              {quandoNaLista(ultima?.em ?? conversa.atividadeEm)}
              {naoLida && (
                <span className="size-2 rounded-full bg-primary" data-nao-lida="">
                  <span className="sr-only">{T.naoLida}</span>
                </span>
              )}
            </span>
          </span>
          <span className="flex min-w-0 items-center gap-1 text-xs text-muted-foreground">
            <TiqueDeEntrega tique={tique} />
            {acerto ? (
              <TrechoDaBusca acerto={acerto} />
            ) : (
              <TextoCortado className={cn('truncate', naoLida && 'font-semibold text-foreground')}>
                {resumoDaUltima(ultima)}
              </TextoCortado>
            )}
            <SeloDoSla sla={conversa.sla} />
            {encerrada && (
              <Badge className="ml-auto" variant="outline">
                {T.statusDaConversa[conversa.status] ?? conversa.status}
              </Badge>
            )}
          </span>
          {(esperando || paraAprovar) && (
            <span className="flex flex-wrap gap-1 pt-0.5">
              {esperando && <Badge variant="warning">{T.seloEsperando}</Badge>}
              {paraAprovar && <Badge variant="info">{T.seloParaAprovar}</Badge>}
            </span>
          )}
        </span>
      </Link>
      {visiveis.length > 0 && (
        <ul
          aria-label={T.etiquetasDaLinha}
          className="relative z-10 -mt-0.5 flex flex-wrap gap-1 pb-1.5 pl-[3.625rem] pr-2.5"
        >
          {visiveis.map((etiqueta) => (
            <li key={etiqueta.id} className="flex min-w-0 max-w-full">
              <EtiquetaChip className="h-5 text-2xs" etiqueta={etiqueta} />
            </li>
          ))}
          {resto > 0 && <li className="text-2xs text-muted-foreground">{TE.maisNaLista(resto)}</li>}
        </ul>
      )}
      {venda && conversa.pessoa && (
        <div className="relative z-10 -mt-1 flex pb-1.5 pl-[3.625rem] pr-2.5">
          <VendaDaConversa aoFalhar={aoFalharTroca} pessoaId={conversa.pessoa.id} venda={venda} />
        </div>
      )}
    </li>
  );
}

/** @param {{ conversaAbertaId: string | null, className?: string }} props */
export function ListaDeConversas({ conversaAbertaId, className }) {
  const [filtro] = useFiltroDaLista();
  const { filtro: etiquetas } = useFiltroPorEtiqueta();
  const { termo } = useBuscaDaLista();
  const [fila] = useFiltroPorFila();
  const consulta = useConversas(filtro, etiquetas, termo, fila);
  const rolagemRef = useRef(null);
  const filtrada = Boolean(filtro || fila) || etiquetas.ids.length > 0;
  const [avisoDaTroca, setAvisoDaTroca] = useState('');
  const maisRef = useRef(null);
  const {
    data,
    error,
    isPending,
    isFetching,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
    refetch,
  } = consulta;
  const conversas = conversasEmOrdem(data?.pages);
  // Só a primeira página desliza: com todas, carregar mais esmaeceria a lista inteira.
  const ordem = conversasEmOrdem(data?.pages.slice(0, 1)).map((conversa) => conversa.id);

  // Sem cancelar a releitura em curso: ela traz a ordem e as prévias novas.
  const carregarMais = () => void fetchNextPage({ cancelRefetch: false });

  useAoAparecer(maisRef, carregarMais, {
    ativo: Boolean(hasNextPage) && !isFetching,
    raizRef: rolagemRef,
  });

  let conteudo;

  if (isPending) {
    conteudo = <EsqueletoDaLista />;
  } else if (error && conversas.length === 0) {
    conteudo = (
      <div className="flow-aparece grid gap-3 p-3">
        <ApiErrorAlert error={error} title={termo ? TB.erro : T.erroConversas} />
        <Button onClick={() => void refetch()} size="sm" type="button" variant="outline">
          {T.tentarDeNovo}
        </Button>
      </div>
    );
  } else if (conversas.length === 0 && termo) {
    conteudo = (
      <div className="flow-aparece grid gap-3 p-3">
        <EmptyState
          className="py-10"
          description={TB.semResultadosDescricao(termo)}
          icon={Search}
          title={TB.semResultadosTitulo}
        />
      </div>
    );
  } else if (conversas.length === 0) {
    conteudo = (
      <EmptyState
        className="flow-aparece m-3 py-10"
        description={filtrada ? T.semConversasNoFiltroDescricao : T.semConversasDescricao}
        icon={MessagesSquare}
        title={filtrada ? T.semConversasNoFiltroTitulo : T.semConversasTitulo}
      />
    );
  } else {
    conteudo = (
      <>
        <ListaAnimada
          // Outro filtro é outra lista: entra inteira, sem deslizar.
          key={JSON.stringify([filtro, chaveDasEtiquetas(etiquetas), termo, fila])}
          aria-label={T.conversas}
          as="ul"
          className="flow-aparece grid gap-0.5 p-2"
          ordem={ordem}
        >
          {conversas.map((conversa) => (
            <ItemDaConversa
              key={conversa.id}
              aberta={conversa.id === conversaAbertaId}
              aoFalharTroca={() => setAvisoDaTroca(T.erroTrocaDeEtapa)}
              conversa={conversa}
              busca={termo}
              etiquetas={etiquetas}
              filtro={filtro}
              fila={fila}
            />
          ))}
        </ListaAnimada>
        {hasNextPage && (
          <div className="px-2 pb-3">
            <Button
              ref={maisRef}
              className="w-full"
              loading={isFetchingNextPage}
              loadingText={T.carregandoMais}
              onClick={carregarMais}
              size="sm"
              type="button"
              variant="ghost"
            >
              {T.carregarMaisConversas}
            </Button>
          </div>
        )}
      </>
    );
  }

  return (
    <section
      aria-label={T.conversas}
      className={cn('flex min-h-0 flex-col border-border bg-card', className)}
      data-tour="atendimento-inbox-lista"
    >
      {/* O título da página já diz "Conversas": aqui ele fica só para o leitor de tela. */}
      <h2 className="sr-only">{T.conversas}</h2>
      <BuscaDaLista />
      <EspacoDosFiltros />
      <div ref={rolagemRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {conteudo}
      </div>
      <StatusToast message={avisoDaTroca} onDismiss={() => setAvisoDaTroca('')} />
    </section>
  );
}
