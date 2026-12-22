/**
 * @file Queries e mutações do financeiro (M7.1). Saldos, listas e fluxo dependem uns dos outros:
 * toda escrita invalida o prefixo `['financeiro']`.
 */
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';

import * as api from '../api/financeiro.api';

export const financeiroKeys = {
  all: () => ['financeiro'],
  categorias: (incluirArquivadas) => ['financeiro', 'categorias', Boolean(incluirArquivadas)],
  contas: () => ['financeiro', 'contas'],
  lancamentos: (query) => ['financeiro', 'lancamentos', query],
  lancamento: (lancamentoId) => ['financeiro', 'lancamento', lancamentoId],
  transferencias: (query) => ['financeiro', 'transferencias', query],
  fluxo: (query) => ['financeiro', 'fluxo', query],
  linhas: (query) => ['financeiro', 'extrato-linhas', query],
  profissionais: () => ['financeiro', 'profissionais'],
  classificacoes: () => ['financeiro', 'classificacoes'],
  comissoes: (query) => ['financeiro', 'comissoes', query],
};

export function useCategorias({ incluirArquivadas = false } = {}) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: financeiroKeys.categorias(incluirArquivadas),
    queryFn: ({ signal }) => api.listarCategorias(authApi, incluirArquivadas, { signal }),
  });
}

export function useContas() {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: financeiroKeys.contas(),
    queryFn: ({ signal }) => api.listarContas(authApi, { signal }),
  });
}

/** @param {string} query de `queryDosLancamentos` */
export function useLancamentos(query) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: financeiroKeys.lancamentos(query),
    queryFn: ({ signal }) => api.listarLancamentos(authApi, query, { signal }),
    placeholderData: keepPreviousData,
  });
}

/** @param {string | null} lancamentoId */
export function useLancamento(lancamentoId) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: financeiroKeys.lancamento(lancamentoId),
    queryFn: ({ signal }) => api.obterLancamento(authApi, lancamentoId, { signal }),
    enabled: Boolean(lancamentoId),
    retry: false,
  });
}

/** @param {string} query */
export function useTransferencias(query) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: financeiroKeys.transferencias(query),
    queryFn: ({ signal }) => api.listarTransferencias(authApi, query, { signal }),
    placeholderData: keepPreviousData,
  });
}

/** @param {string} query de `queryDoFluxo` */
export function useFluxo(query) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: financeiroKeys.fluxo(query),
    queryFn: ({ signal }) => api.obterFluxo(authApi, query, { signal }),
    placeholderData: keepPreviousData,
    retry: false,
  });
}

/** @param {string} query de `queryDasLinhas`; só roda com uma conta escolhida */
export function useLinhasDoExtrato(query, { enabled = true } = {}) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: financeiroKeys.linhas(query),
    queryFn: ({ signal }) => api.listarLinhasDoExtrato(authApi, query, { signal }),
    enabled,
    placeholderData: keepPreviousData,
  });
}

/** Todos, com os arquivados (o nome deles ainda aparece em contas e regras antigas). */
export function useProfissionais({ enabled = true } = {}) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: financeiroKeys.profissionais(),
    queryFn: ({ signal }) => api.listarProfissionais(authApi, { signal }),
    enabled,
  });
}

/** Especialidades e convênios, com os arquivados. */
export function useClassificacoes({ enabled = true } = {}) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: financeiroKeys.classificacoes(),
    queryFn: ({ signal }) => api.listarClassificacoes(authApi, { signal }),
    enabled,
  });
}

/** @param {string} query de `queryDasComissoes` */
export function useComissoes(query) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: financeiroKeys.comissoes(query),
    queryFn: ({ signal }) => api.listarComissoes(authApi, query, { signal }),
    placeholderData: keepPreviousData,
  });
}

/**
 * Mutação do financeiro: `fazer(authApi, variaveis)` e, no fim, invalida tudo do módulo.
 *
 * @template V, R
 * @param {(authApi: import('@/hooks/create-auth-session').AuthApi, variaveis: V) => Promise<R>} fazer
 */
export function useMutacaoFinanceira(fazer) {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (variaveis) => fazer(authApi, variaveis),
    onSettled: () => queryClient.invalidateQueries({ queryKey: financeiroKeys.all() }),
  });
}
