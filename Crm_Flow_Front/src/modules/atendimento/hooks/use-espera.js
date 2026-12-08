/**
 * @file Hooks TanStack Query da espera para juntar mensagens do bot: leitura e gravação.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';

import { obterEspera, salvarEspera } from '../api/espera.api';
import { ATENDIMENTO_FEATURES, PAPEIS_GESTAO_BOT } from '../constants';
import { atendimentoKeys } from '../query-keys';

/** Só DONO com a flag `atendimento.ia` (o mesmo portão do back). */
export function useEspera() {
  const { authApi, user } = useAuth();

  return useQuery({
    queryKey: atendimentoKeys.esperaParaAgrupar(),
    queryFn: ({ signal }) => obterEspera(authApi, { signal }),
    enabled: podeVer({ roles: PAPEIS_GESTAO_BOT, feature: ATENDIMENTO_FEATURES.IA }, user),
  });
}

/** `mutate(segundos)`. Grava no cache o que o back confirmou. */
export function useSalvarEspera() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (segundos) => salvarEspera(authApi, segundos),
    onSuccess: (dados) => queryClient.setQueryData(atendimentoKeys.esperaParaAgrupar(), dados),
  });
}
