/**
 * @file Hooks TanStack Query dos gatilhos de etapa: leitura e gravação (S2-A09).
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';

import { obterGatilhosDeEtapa, salvarGatilhosDeEtapa } from '../api/gatilhos-de-etapa.api';
import { ATENDIMENTO_FEATURES, PAPEIS_PERSONA } from '../constants';
import { atendimentoKeys } from '../query-keys';

/** DONO e MASTER leem, com a flag `atendimento.ia` (o mesmo portão do back). */
export function useGatilhosDeEtapa() {
  const { authApi, user } = useAuth();

  return useQuery({
    queryKey: atendimentoKeys.gatilhosDeEtapa(),
    queryFn: ({ signal }) => obterGatilhosDeEtapa(authApi, { signal }),
    enabled: podeVer({ roles: PAPEIS_PERSONA, feature: ATENDIMENTO_FEATURES.IA }, user),
  });
}

/** `mutate({ etapas, versaoAtual })`. Grava no cache o que o back confirmou. */
export function useSalvarGatilhosDeEtapa() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (entrada) => salvarGatilhosDeEtapa(authApi, entrada),
    onSuccess: (dados) => queryClient.setQueryData(atendimentoKeys.gatilhosDeEtapa(), dados),
  });
}
