/**
 * @file Hooks TanStack Query do fluxo (canvas) das rotinas: catálogo, rascunho, prévia, conversão,
 * gravação e publicação.
 */
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';

import {
  converterRotina,
  descartarRascunhoDaRotina,
  obterCatalogoDoFluxo,
  obterRascunhoDaRotina,
  preverFluxo,
  publicarRotina,
  salvarRascunhoDaRotina,
} from '../api/fluxo-da-rotina.api';
import { atendimentoKeys } from '../query-keys';

export function useCatalogoDoFluxo() {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: atendimentoKeys.catalogoDoFluxo(),
    queryFn: ({ signal }) => obterCatalogoDoFluxo(authApi, { signal }),
  });
}

/** O rascunho sempre é relido ao abrir: a revisão guardada em cache pode estar velha. */
export function useRascunhoDaRotina(id, habilitado = true) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: atendimentoKeys.rotinaRascunho(id),
    queryFn: ({ signal }) => obterRascunhoDaRotina(authApi, id, { signal }),
    enabled: Boolean(id) && habilitado,
    staleTime: 0,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });
}

/** Conferência do desenho atual (`grafoJson` já com o atraso de digitação). */
export function usePreviaDoFluxo(grafoJson) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: atendimentoKeys.previaDoFluxo(grafoJson),
    queryFn: ({ signal }) => preverFluxo(authApi, JSON.parse(grafoJson), { signal }),
    enabled: Boolean(grafoJson),
    placeholderData: keepPreviousData,
    retry: false,
  });
}

/** Gravações; `mudou` lista o que mudou além do rascunho. */
function useGravarFluxo(mutationFn, mudou = []) {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (variaveis) => mutationFn(authApi, variaveis),
    onSuccess: () => {
      for (const queryKey of mudou) {
        queryClient.invalidateQueries({ queryKey });
      }
    },
  });
}

export function useConverterRotina(id) {
  return useGravarFluxo((authApi, modo) => converterRotina(authApi, id, modo));
}

export function useSalvarRascunho(id) {
  return useGravarFluxo((authApi, corpo) => salvarRascunhoDaRotina(authApi, id, corpo));
}

export function useDescartarRascunho(id) {
  return useGravarFluxo((authApi) => descartarRascunhoDaRotina(authApi, id));
}

/** Publicar muda a rotina: a lista e o histórico são refeitos. */
export function usePublicarRotina(id) {
  return useGravarFluxo(
    (authApi, corpo) => publicarRotina(authApi, id, corpo),
    [atendimentoKeys.rotinas(), atendimentoKeys.rotinaVersoes(id)],
  );
}
