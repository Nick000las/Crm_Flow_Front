/**
 * @file Hooks TanStack Query da base de conhecimento do bot: leitura e gravação de FAQ e dados fixos.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';

import {
  criarItemDaBase,
  editarItemDaBase,
  excluirItemDaBase,
  obterBase,
} from '../api/conhecimento.api';
import { ATENDIMENTO_FEATURES, PAPEIS_GESTAO_BOT } from '../constants';
import { atendimentoKeys } from '../query-keys';

/** Base inteira. Só DONO com a flag `atendimento.ia` (o mesmo portão do back). */
export function useBaseDeConhecimento() {
  const { authApi, user } = useAuth();

  return useQuery({
    queryKey: atendimentoKeys.conhecimento(),
    queryFn: ({ signal }) => obterBase(authApi, { signal }),
    enabled: podeVer({ roles: PAPEIS_GESTAO_BOT, feature: ATENDIMENTO_FEATURES.IA }, user),
  });
}

/** Toda gravação refaz a leitura: o back devolve a lista com os ids e a ordem certos. */
function useGravarNaBase(mutationFn) {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (variaveis) => mutationFn(authApi, variaveis),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: atendimentoKeys.conhecimento() }),
  });
}

/** `mutate({ tipo, corpo })`. */
export function useCriarItemDaBase() {
  return useGravarNaBase((authApi, { tipo, corpo }) => criarItemDaBase(authApi, tipo, corpo));
}

/** `mutate({ tipo, id, corpo })`. */
export function useEditarItemDaBase() {
  return useGravarNaBase((authApi, { tipo, id, corpo }) =>
    editarItemDaBase(authApi, tipo, id, corpo),
  );
}

/** `mutateAsync({ tipo, id })`. */
export function useExcluirItemDaBase() {
  return useGravarNaBase((authApi, { tipo, id }) => excluirItemDaBase(authApi, tipo, id));
}
