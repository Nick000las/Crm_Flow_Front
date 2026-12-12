/**
 * @file Hooks TanStack Query do catálogo estruturado (S2-AJ02): a lista inteira (filtrada no
 * cliente), criar, editar, arquivar, prévia e importação, exportação e papel de escrita.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';

import {
  arquivarItemDoCatalogo,
  criarItemDoCatalogo,
  editarItemDoCatalogo,
  exportarCatalogo,
  importarCatalogo,
  listarItensDoCatalogo,
  obterItemDoCatalogo,
  previaDaImportacaoDoCatalogo,
} from '../api/catalogo.api';
import { PAPEIS_ESCRITA_CATALOGO } from '../lib/catalogo';
import { atendimentoKeys } from '../query-keys';

/** DONO e MASTER escrevem; o OPERADOR só lê. É só UX: o back devolve 403 para quem não pode. */
export function usePodeEditarCatalogo() {
  const { user } = useAuth();

  return PAPEIS_ESCRITA_CATALOGO.includes(user?.role);
}

/** Todos os itens (até 500, todos os estados): busca e filtros rodam no cliente, sem espera. */
export function useItensDoCatalogo() {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: atendimentoKeys.catalogoItens(),
    queryFn: ({ signal }) =>
      listarItensDoCatalogo(authApi, { estado: 'todos', limite: 500 }, { signal }),
  });
}

/** Item atual do back, para "recarregar" depois de um 409 de versão. */
export function useRecarregarItemDoCatalogo() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id) => obterItemDoCatalogo(authApi, id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: atendimentoKeys.catalogoTodos() }),
  });
}

/** Toda gravação refaz a lista: o back devolve total, categorias e ordem certos. */
function useGravarNoCatalogo(mutationFn) {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (variaveis) => mutationFn(authApi, variaveis),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: atendimentoKeys.catalogoTodos() }),
  });
}

/** `mutate(corpo)`. */
export function useCriarItemDoCatalogo() {
  return useGravarNoCatalogo((authApi, corpo) => criarItemDoCatalogo(authApi, corpo));
}

/** `mutate({ id, corpo, versao })`. */
export function useEditarItemDoCatalogo() {
  return useGravarNoCatalogo((authApi, { id, corpo, versao }) =>
    editarItemDoCatalogo(authApi, id, corpo, versao),
  );
}

/** `mutateAsync({ id, arquivar })`. */
export function useArquivarItemDoCatalogo() {
  return useGravarNoCatalogo((authApi, { id, arquivar }) =>
    arquivarItemDoCatalogo(authApi, id, arquivar),
  );
}

/** `mutate(texto)`: confere sem gravar. */
export function usePreviaDaImportacao() {
  const { authApi } = useAuth();

  return useMutation({ mutationFn: (texto) => previaDaImportacaoDoCatalogo(authApi, texto) });
}

/** `mutate(texto)`: grava tudo ou nada. */
export function useImportarCatalogo() {
  return useGravarNoCatalogo((authApi, texto) => importarCatalogo(authApi, texto));
}

/** `mutateAsync()` → `{ nomeDoArquivo, conteudo }`. */
export function useExportarCatalogo() {
  const { authApi } = useAuth();

  return useMutation({ mutationFn: () => exportarCatalogo(authApi) });
}
