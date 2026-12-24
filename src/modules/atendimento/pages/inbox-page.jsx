/**
 * @file Caixa de entrada do Atendimento (`/atendimento/inbox`, S1-E01): lista de conversas e
 * conversa aberta lado a lado no desktop e uma coluna por vez no celular, atualizadas pelo
 * socket `/atendimento` (C12).
 */
import { useCallback, useMemo, useRef, useState } from 'react';
import { Keyboard, MessagesSquare } from 'lucide-react';
import { Outlet, useNavigate, useSearchParams } from 'react-router-dom';

import { EmptyState } from '@/components/empty-state';
import { PageHeader } from '@/components/page-header';
import { StatusToast } from '@/components/status-toast';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useRecarregarSessaoAoAbrir } from '@/hooks/use-recarregar-sessao';
import { isMacPlatform } from '@/lib/keyboard-shortcuts';
import { cn } from '@/lib/utils';

import { FaixaConfiguracaoGuiada } from '../components/configuracao-guiada/cartao-de-entrada';
import { ROTAS_ATENDIMENTO } from '../constants';
import { AtalhosDoInboxDialog, TeclasDoAtalho } from '../inbox/components/atalhos-do-inbox-dialog';
import { ConversaAberta } from '../inbox/components/conversa-aberta';
import { ListaDeConversas } from '../inbox/components/lista-de-conversas';
import { PainelLateral } from '../inbox/components/painel-lateral';
import { PreferenciasDeAviso } from '../inbox/components/preferencias-de-aviso';
import { PresencaDoAtendente } from '../inbox/components/presenca-do-atendente';
import { PARAMETRO_DA_CONVERSA } from '../inbox/constants';
import { useAtalhosDoInbox } from '../inbox/hooks/use-atalhos-do-inbox';
import { useAvisosDoInbox, useMarcarComoVista } from '../inbox/hooks/use-avisos-do-inbox';
import { useBuscaDaLista } from '../inbox/hooks/use-busca-da-lista';
import { useFiltroDaLista } from '../inbox/hooks/use-filtro-da-lista';
import { useFiltroPorEtiqueta } from '../inbox/hooks/use-filtro-por-etiqueta';
import { useFiltroPorFila } from '../inbox/hooks/use-filtro-por-fila';
import { useConversas, usePodeUsarInbox } from '../inbox/hooks/use-inbox';
import { ESTADOS_DO_TEMPO_REAL, useInboxTempoReal } from '../inbox/hooks/use-inbox-tempo-real';
import { useAberturaDoPainel } from '../inbox/hooks/use-painel-da-conversa';
import { caminhoDaLista, linkDaConversa } from '../inbox/lib/filtros';
import { conversasEmOrdem } from '../inbox/lib/inbox';
import { TEXTOS_INBOX as T } from '../inbox/lib/inbox-textos';

export default function InboxPage() {
  useRecarregarSessaoAoAbrir();

  const [params] = useSearchParams();
  // Base da caixa: a ficha do lead é rota filha (`/leads/:id`), e a conversa volta para cá.
  const baseDaCaixa = ROTAS_ATENDIMENTO.INBOX;
  const navigate = useNavigate();
  const conversaId = params.get(PARAMETRO_DA_CONVERSA);
  const [aviso, setAviso] = useState('');
  const [ajudaAberta, setAjudaAberta] = useState(false);
  const mac = isMacPlatform();
  const raizRef = useRef(null);
  // J/K seguem a lista que está na tela: o mesmo filtro (`?filtro=`) e a mesma query.
  const [filtro] = useFiltroDaLista();
  const { filtro: etiquetas } = useFiltroPorEtiqueta();
  const { termo } = useBuscaDaLista();
  const [fila] = useFiltroPorFila();
  const consultaDaLista = useConversas(filtro, etiquetas, termo, fila);
  // S2-E03: o painel da pessoa, ao lado da conversa nas telas largas e gaveta nas estreitas.
  const abertura = useAberturaDoPainel();
  const painelFixoAberto = Boolean(conversaId) && abertura.larga && abertura.aberto;
  const { data, hasNextPage, isFetchingNextPage, fetchNextPage } = consultaDaLista;
  const conversaIds = useMemo(
    () => conversasEmOrdem(data?.pages).map((conversa) => conversa.id),
    [data],
  );

  const abrirConversa = useCallback(
    (id) => navigate(linkDaConversa(id, filtro, etiquetas, termo, fila)),
    [navigate, filtro, etiquetas, termo, fila],
  );

  const carregarMais = useCallback(() => {
    if (!isFetchingNextPage) {
      void fetchNextPage({ cancelRefetch: false });
    }
  }, [fetchNextPage, isFetchingNextPage]);

  useAtalhosDoInbox({
    raizRef,
    conversaIds,
    temMais: Boolean(hasNextPage),
    carregarMais,
    abrirConversa,
    abrirAjuda: () => setAjudaAberta(true),
    alternarPainel: conversaId ? abertura.alternar : null,
  });

  const aoPerderAcesso = useCallback(
    (perdidaId) => {
      if (perdidaId === conversaId) {
        setAviso(T.acessoRevogado);
        navigate(baseDaCaixa, { replace: true });
      }
    },
    [conversaId, navigate, baseDaCaixa],
  );

  const aoReceberAviso = useCallback(
    (evento) => {
      const texto = T.avisos[evento.codigo];

      if (texto && evento.conversaId === conversaId) {
        setAviso(texto);
      }
    },
    [conversaId],
  );

  useMarcarComoVista(conversaId);

  const tempoReal = useInboxTempoReal({
    ativo: usePodeUsarInbox(),
    onAviso: aoReceberAviso,
    onConversa: useAvisosDoInbox(),
    onAcessoRevogado: aoPerderAcesso,
  });
  const foraDoAr =
    tempoReal === ESTADOS_DO_TEMPO_REAL.RECONECTANDO ||
    tempoReal === ESTADOS_DO_TEMPO_REAL.INDISPONIVEL;

  return (
    <>
      {/* No celular, com a conversa aberta, o cabeçalho da página dá lugar a ela. */}
      <div
        className={cn(
          // Altura baixa: título só para leitor de tela, as ações continuam à mão.
          '[@media(max-height:600px)]:[&_h1]:sr-only [@media(max-height:600px)]:[&_header]:mb-2 [@media(max-height:600px)]:[&_p]:hidden',
          // No celular, deitado ou em pé, a conversa aberta ocupa o lugar do título.
          conversaId && 'max-md:hidden [@media(max-height:500px)]:hidden',
        )}
      >
        <PageHeader
          actions={
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              {/* S3-C01: "Disponível/Ausente", só com o roteamento ligado pelo dono. */}
              <PresencaDoAtendente />
              <PreferenciasDeAviso>
                {/* Atalhos de teclado não servem no toque: o botão fica do tablet para cima. */}
                <Button
                  aria-keyshortcuts={mac ? 'Meta+/' : 'Control+/'}
                  className="hidden md:inline-flex"
                  onClick={() => setAjudaAberta(true)}
                  size="xs"
                  type="button"
                  variant="outline"
                >
                  <Keyboard aria-hidden="true" data-icon="inline-start" />
                  {T.atalhos}
                  <TeclasDoAtalho className="hidden sm:flex" mac={mac} teclas={['Mod', '/']} />
                </Button>
              </PreferenciasDeAviso>
            </div>
          }
          className="mb-4"
          eyebrow="Atendimento"
          title={T.titulo}
        />
      </div>

      <FaixaConfiguracaoGuiada
        className={cn('peer', conversaId && 'max-md:hidden [@media(max-height:500px)]:hidden')}
      />

      <AtalhosDoInboxDialog onOpenChange={setAjudaAberta} open={ajudaAberta} />

      <StatusToast message={aviso} onDismiss={() => setAviso('')} />

      {foraDoAr && (
        <Alert className="mb-3" variant="warning">
          <p className="text-foreground">{T.tempoRealFora}</p>
        </Alert>
      )}

      <div
        className={cn(
          'relative grid min-h-[min(26rem,calc(100dvh-7rem))] md:h-[calc(100dvh-7rem)] md:peer-data-[convite-da-guiada]:h-[calc(100dvh-11rem)] max-md:flex-1 max-md:basis-0 overflow-hidden rounded-xl border border-border md:grid-cols-[clamp(12rem,35%,20rem)_minmax(0,1fr)]',
          painelFixoAberto &&
            '2xl:grid-cols-[minmax(16rem,20rem)_minmax(0,1fr)_minmax(18rem,22rem)]',
        )}
        data-inbox=""
        ref={raizRef}
        data-tempo-real={tempoReal}
      >
        <ListaDeConversas
          className={cn('md:border-r', conversaId ? 'hidden md:flex' : 'flex')}
          conversaAbertaId={conversaId}
        />
        {conversaId ? (
          <>
            <ConversaAberta
              key={conversaId}
              className="flex"
              conversaId={conversaId}
              painel={{ aberto: abertura.aberto, alternar: abertura.alternar }}
              voltarPara={caminhoDaLista(baseDaCaixa, filtro, etiquetas, termo, fila)}
            />
            <PainelLateral
              key={`painel-${conversaId}`}
              abertura={abertura}
              conversaId={conversaId}
            />
          </>
        ) : (
          <div
            className="flow-aparece hidden min-h-0 items-center justify-center bg-background/60 p-6 md:flex"
            data-tour="atendimento-inbox-conversa"
          >
            <EmptyState
              className="border-none bg-transparent"
              description={T.nenhumaAbertaDescricao}
              icon={MessagesSquare}
              title={T.nenhumaAbertaTitulo}
            />
          </div>
        )}
      </div>
      {/* A ficha do lead (`/leads/:id`) abre por cima; a conversa segue montada atrás dela. */}
      <Outlet context={{ baseDoLead: baseDaCaixa }} />
    </>
  );
}
