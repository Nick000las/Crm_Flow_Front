/**
 * @file Caixa de entrada do Atendimento (`/atendimento/inbox`, S1-E01): lista de conversas e
 * conversa aberta lado a lado no desktop e uma coluna por vez no celular, atualizadas pelo
 * socket `/atendimento` (C12).
 */
import { useCallback, useState } from 'react';
import { MessagesSquare } from 'lucide-react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';

import { EmptyState } from '@/components/empty-state';
import { PageHeader } from '@/components/page-header';
import { StatusToast } from '@/components/status-toast';
import { Alert } from '@/components/ui/alert';
import { useRecarregarSessaoAoAbrir } from '@/hooks/use-recarregar-sessao';
import { cn } from '@/lib/utils';

import { ConversaAberta } from '../inbox/components/conversa-aberta';
import { ListaDeConversas } from '../inbox/components/lista-de-conversas';
import { PARAMETRO_DA_CONVERSA } from '../inbox/constants';
import { usePodeUsarInbox } from '../inbox/hooks/use-inbox';
import { ESTADOS_DO_TEMPO_REAL, useInboxTempoReal } from '../inbox/hooks/use-inbox-tempo-real';
import { TEXTOS_INBOX as T } from '../inbox/lib/inbox-textos';

export default function InboxPage() {
  useRecarregarSessaoAoAbrir();

  const [params] = useSearchParams();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const conversaId = params.get(PARAMETRO_DA_CONVERSA);
  const [aviso, setAviso] = useState('');

  const aoPerderAcesso = useCallback(
    (perdidaId) => {
      if (perdidaId === conversaId) {
        setAviso(T.acessoRevogado);
        navigate(pathname, { replace: true });
      }
    },
    [conversaId, navigate, pathname],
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

  const tempoReal = useInboxTempoReal({
    ativo: usePodeUsarInbox(),
    onAviso: aoReceberAviso,
    onAcessoRevogado: aoPerderAcesso,
  });
  const foraDoAr =
    tempoReal === ESTADOS_DO_TEMPO_REAL.RECONECTANDO ||
    tempoReal === ESTADOS_DO_TEMPO_REAL.INDISPONIVEL;

  return (
    <>
      <PageHeader className="mb-4" eyebrow="Atendimento" title={T.titulo} />

      <StatusToast message={aviso} onDismiss={() => setAviso('')} />

      {foraDoAr && (
        <Alert className="mb-3" variant="warning">
          <p className="text-foreground">{T.tempoRealFora}</p>
        </Alert>
      )}

      <div
        className="grid h-[calc(100dvh-12rem)] min-h-[26rem] overflow-hidden rounded-xl border border-border md:grid-cols-[minmax(16rem,20rem)_1fr]"
        data-inbox=""
        data-tempo-real={tempoReal}
      >
        <ListaDeConversas
          className={cn('md:border-r', conversaId ? 'hidden md:flex' : 'flex')}
          conversaAbertaId={conversaId}
        />
        {conversaId ? (
          <ConversaAberta
            key={conversaId}
            className="flex"
            conversaId={conversaId}
            voltarPara={pathname}
          />
        ) : (
          <div className="hidden min-h-0 items-center justify-center bg-background/60 p-6 md:flex">
            <EmptyState
              className="border-none bg-transparent"
              description={T.nenhumaAbertaDescricao}
              icon={MessagesSquare}
              title={T.nenhumaAbertaTitulo}
            />
          </div>
        )}
      </div>
    </>
  );
}
