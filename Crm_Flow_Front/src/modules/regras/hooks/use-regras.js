/**
 * @file Queries e mutações das regras do tenant (M8.1). Ativar, restaurar e arquivar mexem na lista
 * e nas versões: toda escrita invalida o prefixo `['regras']`, menos a prévia aberta (depois de
 * ativar não há rascunho, e relê-la mostraria um 409 antes de o diálogo fechar).
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';

import * as api from '../api/regras.api';

export const regrasKeys = {
  all: () => ['regras'],
  lista: (tipo) => ['regras', 'lista', tipo ?? null],
  previa: (regraId) => ['regras', 'previa', regraId],
  versoes: (regraId) => ['regras', 'versoes', regraId],
};

/** @param {string} [tipo] só as deste tipo */
export function useRegras(tipo) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: regrasKeys.lista(tipo),
    queryFn: ({ signal }) => api.listarRegras(authApi, tipo, { signal }),
  });
}

/** A prévia nunca vem de cache: o hash vale só para o rascunho que o DONO acabou de ver. */
export function usePrevia(regraId) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: regrasKeys.previa(regraId),
    queryFn: ({ signal }) => api.obterPrevia(authApi, regraId, { signal }),
    enabled: Boolean(regraId),
    gcTime: 0,
    staleTime: 0,
    retry: false,
  });
}

export function useVersoes(regraId) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: regrasKeys.versoes(regraId),
    queryFn: ({ signal }) => api.listarVersoes(authApi, regraId, { signal }),
    enabled: Boolean(regraId),
    retry: false,
  });
}

/**
 * @template V, R
 * @param {(authApi: import('@/hooks/create-auth-session').AuthApi, variaveis: V) => Promise<R>} fazer
 */
export function useMutacaoDeRegra(fazer) {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (variaveis) => fazer(authApi, variaveis),
    onSettled: () =>
      queryClient.invalidateQueries({
        queryKey: regrasKeys.all(),
        predicate: ({ queryKey }) => queryKey[1] !== 'previa',
      }),
  });
}
