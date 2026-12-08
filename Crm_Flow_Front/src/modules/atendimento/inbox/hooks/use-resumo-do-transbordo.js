/**
 * @file Hooks TanStack Query do resumo do transbordo (S1-D05): leitura sem gastar IA e o pedido
 * do texto à IA.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';

import { gerarResumoDoTransbordo, obterResumoDoTransbordo } from '../api/resumo.api';
import { chaveDoResumo } from '../lib/resumo';

/**
 * A chave fica sob a da conversa: o aviso `transbordo` do socket relê o resumo.
 *
 * @param {string} conversaId
 * @param {string | null} desde  início do transbordo; sem ele, nada é buscado
 */
export function useResumoDoTransbordo(conversaId, desde) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: chaveDoResumo(conversaId, desde),
    queryFn: ({ signal }) => obterResumoDoTransbordo(authApi, conversaId, { signal }),
    enabled: Boolean(conversaId && desde),
  });
}

/** "Resumir com IA": a resposta substitui o que está na tela. */
export function useResumirComIa(conversaId, desde) {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => gerarResumoDoTransbordo(authApi, conversaId),
    onSuccess: (resumo) => queryClient.setQueryData(chaveDoResumo(conversaId, desde), resumo),
  });
}
