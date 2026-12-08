/**
 * @file Hooks TanStack Query do prazo de aprovação do bot: leitura e gravação (S1-D02).
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';

import { obterPrazoDeAprovacao, salvarPrazoDeAprovacao } from '../api/prazo.api';
import { ATENDIMENTO_FEATURES, PAPEIS_GESTAO_BOT } from '../constants';
import { atendimentoKeys } from '../query-keys';

/** Só DONO com a flag `atendimento.ia` (o mesmo portão do back). */
export function usePrazoDeAprovacao() {
  const { authApi, user } = useAuth();

  return useQuery({
    queryKey: atendimentoKeys.prazoDeAprovacao(),
    queryFn: ({ signal }) => obterPrazoDeAprovacao(authApi, { signal }),
    enabled: podeVer({ roles: PAPEIS_GESTAO_BOT, feature: ATENDIMENTO_FEATURES.IA }, user),
  });
}

/** `mutate({ prazoMinutos, acao })`. Grava no cache o que o back confirmou. */
export function useSalvarPrazoDeAprovacao() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (entrada) => salvarPrazoDeAprovacao(authApi, entrada),
    onSuccess: (dados) => queryClient.setQueryData(atendimentoKeys.prazoDeAprovacao(), dados),
  });
}
