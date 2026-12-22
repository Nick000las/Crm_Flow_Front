/**
 * @file Hooks TanStack Query dos gatilhos de etapa: leitura e gravação (S2-A09).
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';

import {
  descartarRascunhoDosGatilhos,
  obterGatilhosDeEtapa,
  obterRascunhoDosGatilhos,
  publicarGatilhos,
  salvarGatilhosDeEtapa,
  salvarRascunhoDosGatilhos,
} from '../api/gatilhos-de-etapa.api';
import { ATENDIMENTO_FEATURES, PAPEIS_GESTAO_BOT, PAPEIS_PERSONA } from '../constants';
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
    onSuccess: (dados) => {
      queryClient.setQueryData(atendimentoKeys.gatilhosDeEtapa(), dados);
      // A versão mudou: o rascunho, se houver, passa a `desatualizado`.
      queryClient.invalidateQueries({ queryKey: atendimentoKeys.rascunhoDosGatilhos() });
    },
  });
}

/** O rascunho é só do DONO. Resposta sem `rascunho` conta como "não há rascunho". */
export function useRascunhoDosGatilhos() {
  const { authApi, user } = useAuth();

  return useQuery({
    queryKey: atendimentoKeys.rascunhoDosGatilhos(),
    queryFn: ({ signal }) => obterRascunhoDosGatilhos(authApi, { signal }),
    select: (dados) => dados?.rascunho ?? null,
    enabled: podeVer({ roles: PAPEIS_GESTAO_BOT, feature: ATENDIMENTO_FEATURES.IA }, user),
    staleTime: 0,
  });
}

/** Salvar, descartar e publicar o rascunho; todos relêem o rascunho e a lista publicada. */
function useGravarRascunhoDosGatilhos(mutationFn) {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (variaveis) => mutationFn(authApi, variaveis),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: atendimentoKeys.rascunhoDosGatilhos() }),
  });
}

export const useSalvarRascunhoDosGatilhos = () =>
  useGravarRascunhoDosGatilhos(salvarRascunhoDosGatilhos);

export const useDescartarRascunhoDosGatilhos = () =>
  useGravarRascunhoDosGatilhos((authApi) => descartarRascunhoDosGatilhos(authApi));

export function usePublicarGatilhos() {
  const queryClient = useQueryClient();
  const publicar = useGravarRascunhoDosGatilhos(publicarGatilhos);

  return {
    ...publicar,
    mutateAsync: async (corpo) => {
      const resposta = await publicar.mutateAsync(corpo);

      await queryClient.invalidateQueries({ queryKey: atendimentoKeys.gatilhosDeEtapa() });

      return resposta;
    },
  };
}
