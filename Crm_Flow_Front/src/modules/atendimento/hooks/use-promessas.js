/**
 * @file Hooks TanStack Query das promessas proibidas do bot: leitura e gravação da lista do dono.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';

import { obterPromessas, salvarPromessas } from '../api/promessas.api';
import { ATENDIMENTO_FEATURES, PAPEIS_GESTAO_BOT } from '../constants';
import { atendimentoKeys } from '../query-keys';

/** Só DONO com a flag `atendimento.ia` (o mesmo portão do back). */
export function usePromessas() {
  const { authApi, user } = useAuth();

  return useQuery({
    queryKey: atendimentoKeys.promessasProibidas(),
    queryFn: ({ signal }) => obterPromessas(authApi, { signal }),
    enabled: podeVer({ roles: PAPEIS_GESTAO_BOT, feature: ATENDIMENTO_FEATURES.IA }, user),
  });
}

/** `mutate(lista)`. Grava no cache o que o back confirmou. */
export function useSalvarPromessas() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (promessas) => salvarPromessas(authApi, promessas),
    onSuccess: (dados) => queryClient.setQueryData(atendimentoKeys.promessasProibidas(), dados),
  });
}
