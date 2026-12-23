/**
 * @file Hooks TanStack Query das notas internas e da menção a colega (S2-G03, INB-06 e INB-07).
 * As notas moram sob a chave da conversa: o aviso `conversa` do tempo real as relê.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';

import {
  criarNota,
  editarNota,
  listarColegasParaMencao,
  listarNotas,
  listarVersoesDaNota,
} from '../api/notas.api';
import { inboxKeys } from '../query-keys';

/** As notas da conversa, da mais antiga para a mais nova. Falha na leitura vira sem notas. @param {string} conversaId */
export function useNotas(conversaId) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: inboxKeys.notas(conversaId),
    queryFn: async ({ signal }) => {
      const resposta = await listarNotas(authApi, conversaId, { signal });

      return Array.isArray(resposta?.itens) ? resposta.itens : [];
    },
    enabled: Boolean(conversaId),
  });
}

/**
 * Os colegas que podem ser mencionados. Só busca quando o diálogo da nota abre.
 *
 * @param {string} conversaId
 * @param {boolean} habilitado
 */
export function useColegasParaMencao(conversaId, habilitado) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: inboxKeys.colegasParaMencao(conversaId),
    queryFn: async ({ signal }) => {
      const resposta = await listarColegasParaMencao(authApi, conversaId, { signal });

      return Array.isArray(resposta?.itens) ? resposta.itens : [];
    },
    enabled: Boolean(conversaId) && habilitado,
    staleTime: 0,
  });
}

/** Salva a nota. `mutate({ texto, mencoes })`. @param {string} conversaId */
export function useCriarNota(conversaId) {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (corpo) => criarNota(authApi, conversaId, corpo),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: inboxKeys.notas(conversaId) }),
  });
}

/** `mutate({ texto, mencoes, editadaEm })`. Relê as notas também no erro (409: a nota mudou). */
export function useEditarNota(nota) {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (corpo) => editarNota(authApi, nota, corpo),
    onSettled: () => queryClient.invalidateQueries({ queryKey: inboxKeys.notas(nota.conversaId) }),
  });
}

/** Os textos anteriores; montado só com o diálogo aberto. */
export function useVersoesDaNota(nota) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: [...inboxKeys.notas(nota.conversaId), nota.id, 'versoes', nota.editadaEm],
    queryFn: ({ signal }) => listarVersoesDaNota(authApi, nota, { signal }),
    select: (dados) => (Array.isArray(dados?.itens) ? dados.itens : []),
  });
}
