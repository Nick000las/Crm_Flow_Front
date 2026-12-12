/**
 * @file Hooks TanStack Query da chave "entender imagens": leitura e gravação.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';

import { obterEntenderImagens, salvarEntenderImagens } from '../api/entender-imagens.api';
import { ATENDIMENTO_FEATURES, PAPEIS_GESTAO_BOT } from '../constants';
import { atendimentoKeys } from '../query-keys';

/** Só DONO com a flag `atendimento.ia` (o mesmo portão do back). */
export function useEntenderImagens() {
  const { authApi, user } = useAuth();

  return useQuery({
    queryKey: atendimentoKeys.entenderImagens(),
    queryFn: ({ signal }) => obterEntenderImagens(authApi, { signal }),
    enabled: podeVer({ roles: PAPEIS_GESTAO_BOT, feature: ATENDIMENTO_FEATURES.IA }, user),
  });
}

/** `mutate(ligado)`. Grava no cache o que o back confirmou. */
export function useSalvarEntenderImagens() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (ligado) => salvarEntenderImagens(authApi, ligado),
    onSuccess: (dados) => queryClient.setQueryData(atendimentoKeys.entenderImagens(), dados),
  });
}
