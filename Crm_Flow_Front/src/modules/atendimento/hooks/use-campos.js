/**
 * @file Hooks TanStack Query dos campos que o bot coleta (CFG-05): leitura e gravação.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';

import { obterCamposDoBot, salvarCamposDoBot } from '../api/campos.api';
import { ATENDIMENTO_FEATURES, PAPEIS_GESTAO_BOT } from '../constants';
import { atendimentoKeys } from '../query-keys';

/**
 * Só DONO com a flag `atendimento.ia`. O que está liberado muda no CRM, fora desta tela: a
 * leitura é refeita sempre que a seção abre.
 */
export function useCamposDoBot() {
  const { authApi, user } = useAuth();

  return useQuery({
    queryKey: atendimentoKeys.campos(),
    queryFn: ({ signal }) => obterCamposDoBot(authApi, { signal }),
    enabled: podeVer({ roles: PAPEIS_GESTAO_BOT, feature: ATENDIMENTO_FEATURES.IA }, user),
    staleTime: 0,
  });
}

/**
 * `mutate(campos)`. A resposta do back vira o dado da tela. Na recusa (campo revogado no CRM
 * nesse meio tempo), a lista é relida.
 */
export function useSalvarCamposDoBot() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (campos) => salvarCamposDoBot(authApi, campos),
    onSuccess: (dados) => queryClient.setQueryData(atendimentoKeys.campos(), dados),
    onError: () => queryClient.invalidateQueries({ queryKey: atendimentoKeys.campos() }),
  });
}
