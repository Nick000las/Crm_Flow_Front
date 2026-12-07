/**
 * @file Coluna da conversa aberta: cabeçalho, mensagens agrupadas por dia com rolagem infinita
 * para cima, espaço do rascunho do bot e campo de resposta com a janela de 24 h.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';

import { PAPEIS_DO_ENVIO, PERTO_DO_FIM_PX, STATUS_DA_CONVERSA } from '../constants';
import { useAoAparecer } from '../hooks/use-ao-aparecer';
import { useConversa, useMarcarComoLida, useMensagens } from '../hooks/use-inbox';
import { agruparPorDia, estadoDaJanela, mensagensEmOrdem, nomeDaConversa } from '../lib/inbox';
import { TEXTOS_INBOX as T } from '../lib/inbox-textos';
import { BolhaDaMensagem } from './bolha-da-mensagem';
import { CampoDeResposta } from './campo-de-resposta';
import { EspacoDoRascunho } from './espacos-reservados';

/**
 * Re-renderiza quando a janela de 24 h fecha, para o campo de resposta travar na hora.
 *
 * @param {string | null | undefined} janelaAbertaAte
 */
function useJanela(janelaAbertaAte) {
  const [, setVersao] = useState(0);
  const janela = estadoDaJanela(janelaAbertaAte);
  const fechaEmMs = janela.fechaEmMs;

  useEffect(() => {
    if (fechaEmMs === null) {
      return undefined;
    }

    const espera = window.setTimeout(() => setVersao((versao) => versao + 1), fechaEmMs + 50);

    return () => window.clearTimeout(espera);
  }, [fechaEmMs]);

  return janela;
}

/** @param {{ conversa: import('../api/inbox.api').Conversa, voltarPara: string }} props */
function Cabecalho({ conversa, voltarPara }) {
  const nome = nomeDaConversa(conversa);
  const detalhes = [conversa.contato?.telefone, conversa.canal?.nome].filter(Boolean).join(' · ');

  return (
    <header className="flex shrink-0 items-center gap-2 border-b border-border px-3 py-2.5">
      <Link
        aria-label={T.voltar}
        className={cn(buttonVariants({ variant: 'ghost', size: 'icon-sm' }), 'md:hidden')}
        to={voltarPara}
      >
        <ArrowLeft aria-hidden="true" />
      </Link>
      <div className="grid min-w-0 flex-1 gap-0.5">
        <h2 className="truncate text-sm font-semibold">{nome}</h2>
        {detalhes && <p className="truncate text-xs text-muted-foreground">{detalhes}</p>}
      </div>
      <div className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
        <span className="hidden sm:inline">
          {T.responsavel}: {conversa.responsavel?.nome ?? T.semResponsavel}
        </span>
        <Badge variant={conversa.status === STATUS_DA_CONVERSA.ABERTA ? 'success' : 'outline'}>
          {T.statusDaConversa[conversa.status] ?? conversa.status}
        </Badge>
      </div>
    </header>
  );
}

function EsqueletoDasMensagens() {
  return (
    <div aria-busy="true" className="grid gap-3 p-4" role="status">
      <span className="sr-only">{T.carregandoMensagens}</span>
      <Skeleton className="h-12 w-2/3 rounded-xl" />
      <Skeleton className="ml-auto h-10 w-1/2 rounded-xl" />
      <Skeleton className="h-16 w-3/5 rounded-xl" />
    </div>
  );
}

/**
 * Mensagens da conversa. Mantém a posição ao carregar as antigas (no topo) e desce sozinha
 * quando chega mensagem nova com o usuário perto do fim.
 *
 * @param {{ conversaId: string, usuarioLogadoId?: string }} props
 */
function Mensagens({ conversaId, usuarioLogadoId }) {
  const consulta = useMensagens(conversaId);
  const rolagemRef = useRef(null);
  const antigasRef = useRef(null);
  const pertoDoFim = useRef(true);
  const anterior = useRef({ primeiraId: null, ultimaId: null, altura: 0 });
  const { data, error, isPending, hasNextPage, isFetchingNextPage, fetchNextPage, refetch } =
    consulta;
  const mensagens = mensagensEmOrdem(data?.pages);
  const grupos = agruparPorDia(mensagens);
  const primeiraId = mensagens[0]?.id ?? null;
  const ultimaId = mensagens[mensagens.length - 1]?.id ?? null;

  useAoAparecer(antigasRef, () => void fetchNextPage(), {
    ativo: Boolean(hasNextPage) && !isFetchingNextPage,
    raizRef: rolagemRef,
  });

  useLayoutEffect(() => {
    const caixa = rolagemRef.current;

    if (!caixa) {
      return;
    }

    const antes = anterior.current;

    if (!antes.ultimaId) {
      caixa.scrollTop = caixa.scrollHeight;
    } else if (primeiraId !== antes.primeiraId && ultimaId === antes.ultimaId) {
      // Chegaram as antigas no topo: o que estava na tela fica no lugar.
      caixa.scrollTop += caixa.scrollHeight - antes.altura;
    } else if (ultimaId !== antes.ultimaId && pertoDoFim.current) {
      caixa.scrollTop = caixa.scrollHeight;
    }

    anterior.current = { primeiraId, ultimaId, altura: caixa.scrollHeight };
  }, [primeiraId, ultimaId, mensagens.length]);

  // A caixa encolhe quando o campo de resposta ou um aviso aparece embaixo: quem estava no fim
  // continua vendo a última mensagem.
  useEffect(() => {
    const caixa = rolagemRef.current;

    if (!caixa || typeof ResizeObserver === 'undefined') {
      return undefined;
    }

    const observador = new ResizeObserver(() => {
      if (pertoDoFim.current) {
        caixa.scrollTop = caixa.scrollHeight;
      }

      anterior.current = { ...anterior.current, altura: caixa.scrollHeight };
    });

    observador.observe(caixa);

    return () => observador.disconnect();
  }, []);

  function aoRolar(evento) {
    const caixa = evento.currentTarget;

    pertoDoFim.current =
      caixa.scrollHeight - caixa.scrollTop - caixa.clientHeight < PERTO_DO_FIM_PX;
  }

  let conteudo;

  if (isPending) {
    conteudo = <EsqueletoDasMensagens />;
  } else if (error && mensagens.length === 0) {
    conteudo = (
      <div className="grid gap-3 p-4">
        <ApiErrorAlert error={error} title={T.erroConversa} />
        <Button onClick={() => void refetch()} size="sm" type="button" variant="outline">
          {T.tentarDeNovo}
        </Button>
      </div>
    );
  } else if (mensagens.length === 0) {
    conteudo = <p className="p-6 text-center text-sm text-muted-foreground">{T.semMensagens}</p>;
  } else {
    conteudo = (
      <>
        <div className="flex justify-center py-2">
          {hasNextPage ? (
            <Button
              ref={antigasRef}
              loading={isFetchingNextPage}
              loadingText={T.carregandoMais}
              onClick={() => void fetchNextPage()}
              size="xs"
              type="button"
              variant="ghost"
            >
              {T.carregarMaisMensagens}
            </Button>
          ) : (
            <p className="text-2xs text-muted-foreground">{T.inicioDaConversa}</p>
          )}
        </div>
        <div aria-label={T.mensagens} role="log">
          <ol className="grid gap-4 px-3 pb-4 sm:px-4">
            {grupos.map((grupo) => (
              <li key={grupo.chave} className="grid gap-2">
                <p className="sticky top-0 z-10 flex justify-center py-1">
                  <span className="meta-label rounded-full border border-border bg-background px-2.5 py-0.5 text-muted-foreground">
                    {grupo.rotulo}
                  </span>
                </p>
                <ol className="grid gap-2">
                  {grupo.mensagens.map((mensagem) => (
                    <BolhaDaMensagem
                      key={mensagem.id}
                      mensagem={mensagem}
                      usuarioLogadoId={usuarioLogadoId}
                    />
                  ))}
                </ol>
              </li>
            ))}
          </ol>
        </div>
      </>
    );
  }

  return (
    <div
      ref={rolagemRef}
      className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-background/60"
      onScroll={aoRolar}
    >
      {conteudo}
    </div>
  );
}

/**
 * @param {{ conversaId: string, voltarPara: string, className?: string }} props
 *   Monte com `key={conversaId}`: trocar de conversa zera rolagem e campo de resposta.
 */
export function ConversaAberta({ conversaId, voltarPara, className }) {
  const { user } = useAuth();
  const consulta = useConversa(conversaId);
  const marcarComoLida = useMarcarComoLida();
  const podeEnviar = PAPEIS_DO_ENVIO.includes(user?.role);
  const janela = useJanela(consulta.data?.janelaAbertaAte);
  const marcar = marcarComoLida.mutate;

  useEffect(() => {
    if (podeEnviar) {
      marcar(conversaId);
    }
  }, [conversaId, podeEnviar, marcar]);

  if (consulta.error && !consulta.data) {
    const naoEncontrada = consulta.error?.status === 404;

    return (
      <section aria-label={T.erroConversa} className={cn('flex min-h-0 flex-col p-4', className)}>
        <Link
          className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'mb-3 w-fit md:hidden')}
          to={voltarPara}
        >
          <ArrowLeft aria-hidden="true" data-icon="inline-start" />
          {T.voltar}
        </Link>
        {naoEncontrada ? (
          <p className="text-sm text-muted-foreground" role="status">
            {T.conversaNaoEncontrada}
          </p>
        ) : (
          <ApiErrorAlert error={consulta.error} title={T.erroConversa} />
        )}
      </section>
    );
  }

  const conversa = consulta.data;

  return (
    <section
      aria-label={conversa ? nomeDaConversa(conversa) : T.carregandoMensagens}
      className={cn('flex min-h-0 flex-col bg-card', className)}
      data-conversa-aberta={conversaId}
    >
      {conversa ? (
        <Cabecalho conversa={conversa} voltarPara={voltarPara} />
      ) : (
        <div className="flex h-14 shrink-0 items-center border-b border-border px-3">
          <Skeleton className="h-4 w-40" />
        </div>
      )}
      <Mensagens conversaId={conversaId} usuarioLogadoId={user?.id} />
      <EspacoDoRascunho conversaId={conversaId} />
      {conversa && (
        <CampoDeResposta conversaId={conversaId} janela={janela} podeEnviar={podeEnviar} />
      )}
    </section>
  );
}
