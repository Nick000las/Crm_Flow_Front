/**
 * @file Hooks da exportação das conversas de um titular (S2-G11): lista os pedidos (com nova busca
 * enquanto algum está em preparo), pede um arquivo novo e obtém a URL de download.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';

import {
  baixarExportacaoDoTitular,
  listarExportacoesDoTitular,
  pedirExportacaoDoTitular,
} from '../api/exportacao-do-titular.api';
import { atendimentoKeys } from '../query-keys';

/** Intervalo da nova busca enquanto um arquivo está sendo preparado (ms). */
const INTERVALO_DE_PREPARO_MS = 3000;

/** @param {string} pessoaId */
const chaveDasExportacoes = (pessoaId) => [
  ...atendimentoKeys.inbox(),
  'pessoas',
  pessoaId,
  'exportacoes',
];

/**
 * @param {string} pessoaId
 * @param {{ enabled?: boolean }} [opcoes]
 */
export function useExportacoesDoTitular(pessoaId, opcoes = {}) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: chaveDasExportacoes(pessoaId),
    queryFn: ({ signal }) => listarExportacoesDoTitular(authApi, pessoaId, { signal }),
    enabled: Boolean(pessoaId) && (opcoes.enabled ?? true),
    refetchInterval: (consulta) =>
      (consulta.state.data ?? []).some((pedido) => pedido.status === 'pendente')
        ? INTERVALO_DE_PREPARO_MS
        : false,
  });
}

/** @param {string} pessoaId */
export function usePedirExportacaoDoTitular(pessoaId) {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => pedirExportacaoDoTitular(authApi, pessoaId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: chaveDasExportacoes(pessoaId) });
    },
  });
}

/** @param {string} pessoaId */
export function useBaixarExportacaoDoTitular(pessoaId) {
  const { authApi } = useAuth();

  return useMutation({
    mutationFn: (exportacaoId) => baixarExportacaoDoTitular(authApi, pessoaId, exportacaoId),
  });
}
