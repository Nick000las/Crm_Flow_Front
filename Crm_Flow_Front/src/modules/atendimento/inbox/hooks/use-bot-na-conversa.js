/**
 * @file Hooks TanStack Query do bot na conversa (S1-D07): o estado (relido pelos avisos da
 * conversa no socket e quando a pausa vence), devolver ao bot e pausar.
 */
import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';

import { devolverAoBot, obterBotDaConversa, pausarBot } from '../api/bot-na-conversa.api';
import { esperaAteFimDaPausa } from '../lib/bot-na-conversa';
import { inboxKeys } from '../query-keys';

/**
 * O estado do bot na conversa. Com pausa, relê logo depois do prazo (o back encerra a vencida).
 *
 * @param {string} conversaId
 */
export function useBotDaConversa(conversaId) {
  const { authApi } = useAuth();
  const consulta = useQuery({
    queryKey: inboxKeys.bot(conversaId),
    queryFn: ({ signal }) => obterBotDaConversa(authApi, conversaId, { signal }),
    enabled: Boolean(conversaId),
    select: (resposta) => resposta?.bot ?? null,
  });
  const espera = esperaAteFimDaPausa(consulta.data);
  const { refetch } = consulta;

  useEffect(() => {
    if (espera === null) {
      return undefined;
    }

    const timer = window.setTimeout(() => void refetch(), espera);

    return () => window.clearTimeout(timer);
  }, [espera, refetch]);

  return consulta;
}

/**
 * Grava a resposta da ação no cache do estado e relê o resto da conversa (filtros, cabeçalho):
 * devolver muda "aguardando humano" e pausar muda o modo do bot.
 *
 * @param {string} conversaId
 */
function useAoMudarOBot(conversaId) {
  const queryClient = useQueryClient();

  return {
    onSuccess: (resposta) => queryClient.setQueryData(inboxKeys.bot(conversaId), resposta),
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: inboxKeys.conversa(conversaId) }),
        queryClient.invalidateQueries({ queryKey: inboxKeys.listas() }),
        queryClient.invalidateQueries({ queryKey: inboxKeys.contagens() }),
      ]),
  };
}

/** "Devolver ao bot". @param {string} conversaId */
export function useDevolverAoBot(conversaId) {
  const { authApi } = useAuth();

  return useMutation({
    mutationFn: () => devolverAoBot(authApi, conversaId),
    ...useAoMudarOBot(conversaId),
  });
}

/** "Pausar bot" por `minutos`. @param {string} conversaId */
export function usePausarBot(conversaId) {
  const { authApi } = useAuth();

  return useMutation({
    mutationFn: (minutos) => pausarBot(authApi, conversaId, minutos),
    ...useAoMudarOBot(conversaId),
  });
}
