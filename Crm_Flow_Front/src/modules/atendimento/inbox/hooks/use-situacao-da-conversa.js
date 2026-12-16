/**
 * @file Mutação da situação da conversa (S2-G05, INB-15): ao gravar, relê o cabeçalho e a lista,
 * para o filtro e o estado da conversa baterem com o servidor.
 */
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';

import { alterarSituacao } from '../api/situacao.api';
import { inboxKeys } from '../query-keys';

/**
 * @param {string} conversaId
 * @returns {import('@tanstack/react-query').UseMutationResult<import('../api/situacao.api').EstadoDaSituacao, Error, Parameters<typeof alterarSituacao>[2]>}
 */
export function useAlterarSituacao(conversaId) {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (corpo) => alterarSituacao(authApi, conversaId, corpo),
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: inboxKeys.cabecalho(conversaId) }),
        queryClient.invalidateQueries({ queryKey: inboxKeys.listas() }),
      ]),
  });
}
