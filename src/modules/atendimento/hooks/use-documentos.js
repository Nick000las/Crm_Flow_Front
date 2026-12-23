/**
 * @file Hooks do envio de documentos, da validade por trecho e da trilha de auditoria (S3-F07).
 * Só DONO com `atendimento.ia` (o mesmo portão do back).
 */
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';

import {
  atualizarValidadeDoTrecho,
  enviarDocumento,
  listarAuditoria,
  listarTrechos,
  reprocessarDocumento,
} from '../api/documentos.api';
import { atendimentoKeys } from '../query-keys';

/** Mutação que refaz a lista de documentos (e os trechos e o histórico, sob a mesma chave). */
function useGravarNosDocumentos(mutationFn) {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (variaveis) => mutationFn(authApi, variaveis),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: atendimentoKeys.documentosDaBase() }),
  });
}

/** `mutateAsync({ arquivo, validoAte })`. */
export const useEnviarDocumento = () => useGravarNosDocumentos(enviarDocumento);

/** `mutateAsync(id)`. */
export const useReprocessarDocumento = () => useGravarNosDocumentos(reprocessarDocumento);

/** `mutateAsync({ documentoId, trechoId, validoAte })`. */
export const useAtualizarValidadeDoTrecho = () => useGravarNosDocumentos(atualizarValidadeDoTrecho);

/** Os trechos de um documento; montado só com o painel aberto. */
export function useTrechosDoDocumento(id) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: [...atendimentoKeys.documentosDaBase(), id, 'trechos'],
    queryFn: ({ signal }) => listarTrechos(authApi, id, { signal }),
    select: (dados) => (Array.isArray(dados?.itens) ? dados.itens : []),
  });
}

/** A trilha em páginas; montada só com o diálogo aberto. */
export function useAuditoriaDosDocumentos() {
  const { authApi } = useAuth();

  return useInfiniteQuery({
    queryKey: [...atendimentoKeys.documentosDaBase(), 'auditoria'],
    queryFn: ({ pageParam, signal }) => listarAuditoria(authApi, pageParam, { signal }),
    initialPageParam: null,
    getNextPageParam: (pagina) => pagina?.proximoCursor ?? undefined,
    staleTime: 0,
  });
}
