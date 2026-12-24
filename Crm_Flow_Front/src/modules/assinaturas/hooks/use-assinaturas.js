/**
 * @file Consultas e gravações do módulo Assinaturas (M9.1 a M9.8). Toda gravação relê o
 * módulo inteiro; a ação sobre uma assinatura troca o detalhe pela resposta.
 */
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';

import * as api from '../api/assinaturas.api';
import { permissoesDe } from '../lib/assinaturas';
import { MESES_DAS_METRICAS } from '../lib/metricas';

const RAIZ = 'assinaturas';

function useConsulta(chave, buscar, opcoes) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: [RAIZ, ...chave],
    queryFn: ({ signal }) => buscar(authApi, { signal }),
    ...opcoes,
  });
}

/** Listas fixas dos formulários e o que a pessoa pode fazer. */
export function useOpcoes() {
  const consulta = useConsulta(['opcoes'], api.buscarOpcoes);

  return { ...consulta, permissoes: permissoesDe(consulta.data) };
}

/** No mesmo formato do painel do MASTER (`useAdminRecurso`): a tela é uma só. */
export function useMetricas() {
  const { data, error, isPending, isFetching, refetch } = useConsulta(
    ['metricas'],
    (authApi, opcoes) => api.buscarMetricas(authApi, MESES_DAS_METRICAS, opcoes),
  );

  return {
    dados: data ?? null,
    erro: error,
    carregando: isPending,
    atualizando: isFetching && !isPending,
    recarregar: () => refetch(),
  };
}

/** @param {string} query de `queryDaLista` */
export const useClientes = (query) =>
  useConsulta(
    ['clientes', query],
    (authApi, opcoes) => api.listarClientes(authApi, query, opcoes),
    {
      placeholderData: keepPreviousData,
    },
  );

/** @param {string} clienteId */
export const useCliente = (clienteId) =>
  useConsulta(
    ['cliente', clienteId],
    (authApi, opcoes) => api.buscarCliente(authApi, clienteId, opcoes),
    { enabled: Boolean(clienteId) },
  );

/** @param {'planos' | 'addons'} tipo @param {boolean} incluirArquivados */
export const useItens = (tipo, incluirArquivados) =>
  useConsulta(
    [tipo, incluirArquivados],
    (authApi, opcoes) => api.listarItens(authApi, tipo, incluirArquivados, opcoes),
    { placeholderData: keepPreviousData },
  );

/** @param {'planos' | 'addons'} tipo @param {string} itemId @param {{ pagina: number, tamanho: number }} pagina */
export const useVersoes = (tipo, itemId, pagina) =>
  useConsulta(
    [tipo, 'versoes', itemId, pagina],
    (authApi, opcoes) => api.listarVersoes(authApi, tipo, itemId, pagina, opcoes),
    { placeholderData: keepPreviousData },
  );

/** @param {{ incluirArquivados: boolean, pagina: number, tamanho: number }} filtro */
export const useCupons = (filtro) =>
  useConsulta(['cupons', filtro], (authApi, opcoes) => api.listarCupons(authApi, filtro, opcoes), {
    placeholderData: keepPreviousData,
  });

/** @param {(api: import('@/hooks/create-auth-session').AuthApi, variaveis: any) => Promise<any>} gravar */
export function useGravacao(gravar) {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (variaveis) => gravar(authApi, variaveis),
    // Também no erro: 404 e 409 dizem que a lista da tela está velha.
    onSettled: () => queryClient.invalidateQueries({ queryKey: [RAIZ] }),
  });
}

/** Os que podem ser aplicados agora. */
export const useCuponsAtivos = () => useConsulta(['cupons', 'ativos'], api.listarCuponsAtivos);

/** @param {string} query de `queryDaLista` */
export const useAssinaturas = (query) =>
  useConsulta(
    ['assinaturas', query],
    (authApi, opcoes) => api.listarAssinaturas(authApi, query, opcoes),
    { placeholderData: keepPreviousData },
  );

const chaveDaAssinatura = (assinaturaId) => [RAIZ, 'assinatura', assinaturaId];

/** @param {string} assinaturaId */
export const useAssinatura = (assinaturaId) =>
  useConsulta(['assinatura', assinaturaId], (authApi, opcoes) =>
    api.buscarAssinatura(authApi, assinaturaId, opcoes),
  );

/** @param {string} assinaturaId @param {'cobrancas' | 'eventos'} lista @param {{ pagina: number, tamanho: number }} pagina */
export const useListaDaAssinatura = (assinaturaId, lista, pagina) =>
  useConsulta(
    [lista, assinaturaId, pagina],
    (authApi, opcoes) => api.listarDaAssinatura(authApi, assinaturaId, lista, pagina, opcoes),
    { placeholderData: keepPreviousData },
  );

/**
 * Ação sobre uma assinatura. A resposta já é o detalhe atualizado; o resto do módulo (cobranças,
 * histórico, listas, usos do cupom) é relido. No erro, relê também o detalhe: o 409 diz que ele mudou.
 *
 * @param {string} assinaturaId
 * @param {(api: import('@/hooks/create-auth-session').AuthApi, assinaturaId: string, variaveis: any) => Promise<any>} fazer
 */
export function useAcaoDaAssinatura(assinaturaId, fazer) {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();
  const chave = chaveDaAssinatura(assinaturaId);

  return useMutation({
    mutationFn: (variaveis) => fazer(authApi, assinaturaId, variaveis),
    onSuccess: async (assinatura) => {
      // Uma leitura em voo chegaria depois, com o estado de antes.
      await queryClient.cancelQueries({ queryKey: chave });
      queryClient.setQueryData(chave, assinatura);

      queryClient.invalidateQueries({
        queryKey: [RAIZ],
        predicate: ({ queryKey }) => queryKey[1] !== chave[1] || queryKey[2] !== assinaturaId,
      });
    },
    onError: () => queryClient.invalidateQueries({ queryKey: [RAIZ] }),
  });
}

/** @param {string} query de `queryDaLista` */
export const useMigraveis = (query) =>
  useConsulta(
    ['migracao', query],
    (authApi, opcoes) => api.listarMigraveis(authApi, query, opcoes),
    { placeholderData: keepPreviousData },
  );

/** @param {string} query de `queryDaLista` */
export const useNotas = (query) =>
  useConsulta(['notas', query], (authApi, opcoes) => api.listarNotas(authApi, query, opcoes), {
    placeholderData: keepPreviousData,
  });

/** @param {string} assinaturaId @param {string} cobrancaId */
export const useFatura = (assinaturaId, cobrancaId) =>
  useConsulta(['fatura', assinaturaId, cobrancaId], (authApi, opcoes) =>
    api.buscarFatura(authApi, assinaturaId, cobrancaId, opcoes),
  );

/** @param {string} busca vazia não busca */
export const useServicosDaPrefeitura = (busca) =>
  useConsulta(
    ['servicos', busca],
    (authApi, opcoes) => api.buscarServicos(authApi, busca, opcoes),
    // Sem lista na prefeitura ou sem o Asaas, a pessoa preenche à mão: não vale esperar.
    { enabled: Boolean(busca), retry: false },
  );

/** Contrata ou migra; a resposta já é o detalhe da assinatura nova. @param {typeof api.contratar} gravar */
export function useContratacao(gravar = api.contratar) {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (corpo) => gravar(authApi, corpo),
    onSuccess: (assinatura) =>
      queryClient.setQueryData(chaveDaAssinatura(assinatura.id), assinatura),
    onSettled: () => queryClient.invalidateQueries({ queryKey: [RAIZ] }),
  });
}

/** Cálculo sem gravação. No erro, relê o módulo: o que a tela mostra pode ter mudado. */
export function usePreviaDaAssinatura(calcular) {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (corpo) => calcular(authApi, corpo),
    onError: () => queryClient.invalidateQueries({ queryKey: [RAIZ] }),
  });
}
