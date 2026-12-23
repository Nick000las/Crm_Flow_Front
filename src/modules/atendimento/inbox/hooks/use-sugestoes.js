/**
 * @file Hooks das sugestões de ação do bot na conversa (S2-A15): a lista, aprovar e rejeitar com
 * motivo. Decidir relê a lista, as mensagens e as métricas de aprovação por ação.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';

import { atendimentoKeys } from '../../query-keys';
import { aprovarSugestao, listarSugestoes, rejeitarSugestao } from '../api/sugestoes.api';
import { inboxKeys } from '../query-keys';

/** As sugestões da conversa (todas as situações; a tela filtra as pendentes). */
export function useSugestoes(conversaId, { enabled = true } = {}) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: inboxKeys.sugestoes(conversaId),
    queryFn: ({ signal }) => listarSugestoes(authApi, conversaId, { signal }),
    select: (dados) => (Array.isArray(dados?.itens) ? dados.itens : []),
    enabled: Boolean(conversaId) && enabled,
  });
}

/** Relê o que a decisão muda, com sucesso ou erro (409: outra pessoa decidiu antes). */
function useReler(conversaId) {
  const queryClient = useQueryClient();

  return () =>
    Promise.all(
      [
        inboxKeys.sugestoes(conversaId),
        inboxKeys.mensagens(conversaId),
        inboxKeys.cabecalho(conversaId),
        inboxKeys.historico(conversaId),
        atendimentoKeys.ferramentasMetricas(),
      ].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
    );
}

/** `mutate({ chamadaId })`. */
export function useAprovarSugestao(conversaId) {
  const { authApi } = useAuth();
  const reler = useReler(conversaId);

  return useMutation({
    mutationFn: ({ chamadaId }) => aprovarSugestao(authApi, conversaId, chamadaId),
    onSettled: reler,
  });
}

/** `mutate({ chamadaId, motivo, texto? })`. */
export function useRejeitarSugestao(conversaId) {
  const { authApi } = useAuth();
  const reler = useReler(conversaId);

  return useMutation({
    mutationFn: ({ chamadaId, ...corpo }) =>
      rejeitarSugestao(authApi, conversaId, chamadaId, corpo),
    onSettled: reler,
  });
}
