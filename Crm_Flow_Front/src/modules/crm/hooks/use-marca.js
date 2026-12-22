/**
 * @file Logo da marca do orçamento: leitura e troca/remoção (só DONO no back).
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';

import { obterMarca, removerLogoDaMarca, salvarLogoDaMarca } from '../api/marca.api';
import { crmKeys } from '../query-keys';

const CHAVE = crmKeys.marca();

export function useMarca() {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: CHAVE,
    queryFn: ({ signal }) => obterMarca(authApi, { signal }),
  });
}

/** Troca e remoção: depois de gravar, relê a marca do back (fonte da verdade). */
function useMutacaoDaMarca(mutationFn) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CHAVE }),
  });
}

export function useSalvarLogo() {
  const { authApi } = useAuth();

  return useMutacaoDaMarca((logo) => salvarLogoDaMarca(authApi, logo));
}

export function useRemoverLogo() {
  const { authApi } = useAuth();

  return useMutacaoDaMarca(() => removerLogoDaMarca(authApi));
}
