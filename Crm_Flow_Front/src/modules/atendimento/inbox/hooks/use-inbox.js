/**
 * @file Hooks TanStack Query da caixa de entrada: lista e mensagens com rolagem infinita,
 * cabeçalho da conversa, envio de texto e "lida" ao abrir.
 */
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';

import { ATENDIMENTO_FEATURES } from '../../constants';
import {
  enviarMensagem,
  listarConversas,
  listarMensagens,
  marcarComoLida,
  obterConversa,
} from '../api/inbox.api';
import { ESCOPOS_DA_LISTA, PAGINACAO_DO_INBOX, PAPEIS_DO_INBOX } from '../constants';
import { janelaDoErro } from '../lib/inbox';
import { inboxKeys } from '../query-keys';

/** @param {{ proximoCursor: string | null }} pagina */
const proximoCursor = (pagina) => pagina.proximoCursor ?? undefined;

/** Papel e flag do inbox (o mesmo portão da rota e do back). */
export function usePodeUsarInbox() {
  const { user } = useAuth();

  return podeVer({ roles: PAPEIS_DO_INBOX, feature: ATENDIMENTO_FEATURES.INBOX }, user);
}

/** Lista de conversas, da atividade mais recente para a mais antiga; rola para baixo. */
export function useConversas(escopo = ESCOPOS_DA_LISTA.TODAS) {
  const { authApi } = useAuth();
  const habilitado = usePodeUsarInbox();

  return useInfiniteQuery({
    queryKey: inboxKeys.lista(escopo),
    queryFn: ({ pageParam, signal }) =>
      listarConversas(
        authApi,
        { escopo, limite: PAGINACAO_DO_INBOX.CONVERSAS, cursor: pageParam },
        { signal },
      ),
    initialPageParam: null,
    getNextPageParam: proximoCursor,
    enabled: habilitado,
  });
}

/** Cabeçalho da conversa aberta (com a janela de 24 h). */
export function useConversa(conversaId) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: inboxKeys.cabecalho(conversaId),
    queryFn: ({ signal }) => obterConversa(authApi, conversaId, { signal }),
    enabled: Boolean(conversaId),
  });
}

/**
 * Mensagens da conversa. Cada página vem da mais nova para a mais antiga; a próxima página
 * é a das mais antigas (rolagem para cima).
 */
export function useMensagens(conversaId) {
  const { authApi } = useAuth();

  return useInfiniteQuery({
    queryKey: inboxKeys.mensagens(conversaId),
    queryFn: ({ pageParam, signal }) =>
      listarMensagens(
        authApi,
        conversaId,
        { limite: PAGINACAO_DO_INBOX.MENSAGENS, cursor: pageParam },
        { signal },
      ),
    initialPageParam: null,
    getNextPageParam: proximoCursor,
    enabled: Boolean(conversaId),
  });
}

/**
 * Envia texto. O 201 traz `envioEstado: 'pendente'`; os tiques seguintes chegam pelo socket.
 * No 422 `JANELA_FECHADA`, o cabeçalho passa a mostrar a janela fechada na hora.
 */
export function useEnviarMensagem(conversaId) {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (texto) => enviarMensagem(authApi, conversaId, { tipo: 'texto', texto }),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: inboxKeys.mensagens(conversaId) }),
        queryClient.invalidateQueries({ queryKey: inboxKeys.listas() }),
      ]),
    onError: (erro) => {
      const janelaAbertaAte = janelaDoErro(erro);

      if (janelaAbertaAte === undefined) {
        return;
      }

      queryClient.setQueryData(inboxKeys.cabecalho(conversaId), (atual) =>
        atual ? { ...atual, janelaAbertaAte } : atual,
      );

      void queryClient.invalidateQueries({ queryKey: inboxKeys.cabecalho(conversaId) });
    },
  });
}

/** "Lida" no WhatsApp do cliente ao abrir a conversa. Falha não aparece: é só um aviso. */
export function useMarcarComoLida() {
  const { authApi } = useAuth();

  return useMutation({
    mutationFn: (conversaId) => marcarComoLida(authApi, conversaId),
  });
}
