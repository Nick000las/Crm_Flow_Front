/**
 * @file Hooks TanStack Query das mensagens automáticas do bot (S1-C09): leitura e gravação.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';

import {
  obterMensagensAutomaticas,
  salvarMensagensAutomaticas,
} from '../api/mensagens-automaticas.api';
import { ATENDIMENTO_FEATURES, PAPEIS_GESTAO_BOT } from '../constants';
import { atendimentoKeys } from '../query-keys';

/** Só DONO com a flag `atendimento.ia` (o mesmo portão do back). */
export function useMensagensAutomaticas() {
  const { authApi, user } = useAuth();

  return useQuery({
    queryKey: atendimentoKeys.mensagensAutomaticas(),
    queryFn: ({ signal }) => obterMensagensAutomaticas(authApi, { signal }),
    enabled: podeVer({ roles: PAPEIS_GESTAO_BOT, feature: ATENDIMENTO_FEATURES.IA }, user),
  });
}

/** `mutate(mensagens)`. O cache recebe o que o servidor confirmou. */
export function useSalvarMensagensAutomaticas() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (mensagens) => salvarMensagensAutomaticas(authApi, mensagens),
    onSuccess: (dados) => queryClient.setQueryData(atendimentoKeys.mensagensAutomaticas(), dados),
  });
}
