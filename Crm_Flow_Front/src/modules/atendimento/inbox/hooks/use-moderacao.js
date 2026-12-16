/**
 * @file Hooks da moderação da conversa (S2-G08): o bloqueio do contato (leitura e mutação) e a
 * marca de mensagem ofensiva. Papel aqui é só UX; o back decide com 403/404.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';

import {
  definirBloqueioDoContato,
  definirMensagemOfensiva,
  obterBloqueioDoContato,
} from '../api/moderacao.api';
import { inboxKeys } from '../query-keys';

/** 403 e 404 não melhoram com nova tentativa. */
const repetir = (tentativas, erro) => ![403, 404].includes(erro?.status) && tentativas < 2;

/** @param {string} conversaId */
export function useBloqueioDoContato(conversaId) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: inboxKeys.bloqueio(conversaId),
    queryFn: ({ signal }) => obterBloqueioDoContato(authApi, conversaId, { signal }),
    enabled: Boolean(conversaId),
    retry: repetir,
  });
}

/** `mutate(bloqueado)`: grava e põe no cache o que o back confirmou. */
export function useDefinirBloqueio(conversaId) {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (bloqueado) => definirBloqueioDoContato(authApi, conversaId, bloqueado),
    onSuccess: (dados) => queryClient.setQueryData(inboxKeys.bloqueio(conversaId), dados),
  });
}

/** `mutate(ofensiva)`: marca ou desmarca a mensagem recebida; relê as mensagens da conversa. */
export function useMarcarOfensiva(conversaId, mensagemId) {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (ofensiva) => definirMensagemOfensiva(authApi, mensagemId, ofensiva),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: inboxKeys.mensagens(conversaId) }),
  });
}
