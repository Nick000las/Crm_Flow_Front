/**
 * @file Otimista, como a ordem de Listas: muda ao soltar e volta se o back recusar.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';

import {
  atualizarPipeline,
  criarPipeline,
  criarStatus,
  duplicarPipeline,
  excluirPipeline,
  listarModelos,
  listarPipelines,
  moverNegocios,
  reordenarStatus,
} from '../api/pipelines.api';
import { comStatusReordenados } from '../lib/pipelines';
import { crmKeys } from '../query-keys';
import { invalidarStatus } from './use-listas';

const CHAVE = crmKeys.pipelines();

/** A consulta dos funis, a mesma no hook e na busca adiantada (`telas.jsx`). */
export const consultaDosFunis = (authApi) => ({
  queryKey: CHAVE,
  queryFn: ({ signal }) => listarPipelines(authApi, { signal }),
});

/** @param {{ enabled?: boolean }} [opcoes]  `enabled: false` adia a leitura (ex.: até abrir um menu) */
export function usePipelines({ enabled = true } = {}) {
  const { authApi } = useAuth();

  return useQuery({ ...consultaDosFunis(authApi), enabled });
}

/**
 * Modelos de funil, limite do plano e uso. Recarrega junto com os funis (mesmo prefixo de chave).
 *
 * @param {{ enabled?: boolean }} [opcoes]
 */
export function useModelosDeFunil({ enabled = true } = {}) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: crmKeys.modelosDeFunil(),
    queryFn: ({ signal }) => listarModelos(authApi, { signal }),
    enabled,
  });
}

/** A resposta de escrita não traz a lista: recarrega sempre. */
function useMutacaoDePipeline(mutationFn) {
  const queryClient = useQueryClient();

  return useMutation({ mutationFn, onSuccess: () => invalidarStatus(queryClient) });
}

export function useCriarPipeline() {
  const { authApi } = useAuth();

  return useMutacaoDePipeline((corpo) => criarPipeline(authApi, corpo));
}

export function useDuplicarPipeline() {
  const { authApi } = useAuth();

  return useMutacaoDePipeline((id) => duplicarPipeline(authApi, id));
}

export function useAtualizarPipeline() {
  const { authApi } = useAuth();

  return useMutacaoDePipeline(({ id, parcial }) => atualizarPipeline(authApi, id, parcial));
}

export function useExcluirPipeline() {
  const { authApi } = useAuth();

  return useMutacaoDePipeline((id) => excluirPipeline(authApi, id));
}

/** Otimista, como a ordem de Listas: muda ao soltar e volta se o back recusar. */
export function useReordenarStatus(pipelineId) {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (ids) => reordenarStatus(authApi, pipelineId, ids),
    onMutate: async (ids) => {
      await queryClient.cancelQueries({ queryKey: CHAVE });

      const anterior = queryClient.getQueryData(CHAVE);

      queryClient.setQueryData(CHAVE, (pipelines) =>
        pipelines ? comStatusReordenados(pipelines, pipelineId, ids) : pipelines,
      );

      return { anterior };
    },
    onError: (_erro, _variaveis, contexto) => queryClient.setQueryData(CHAVE, contexto?.anterior),
    onSuccess: () => invalidarStatus(queryClient),
  });
}

/**
 * Cria a etapa e, se pedir posição, reordena em seguida (o `POST` não escolhe onde ela entra).
 * Se só a reordenação falhar, a etapa existe: recarrega de qualquer jeito.
 *
 * Variáveis: `{ corpo, ordem?: (novoId: string) => string[] }`.
 *
 * @param {string} pipelineId
 */
export function useCriarEtapa(pipelineId) {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ corpo, ordem }) => {
      const nova = await criarStatus(authApi, pipelineId, corpo);

      if (ordem) {
        await reordenarStatus(authApi, pipelineId, ordem(nova.id));
      }

      return nova;
    },
    onSettled: () => invalidarStatus(queryClient),
  });
}

/**
 * Move os negócios ativos de uma etapa para outra. Recarrega o funil (`usos`) mesmo com falha
 * parcial, para a tela mostrar quantos ainda dependem da etapa.
 *
 * Variáveis: `{ opcaoId, corpo }`.
 *
 * @param {string} pipelineId
 */
export function useMoverNegocios(pipelineId) {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ opcaoId, corpo }) => moverNegocios(authApi, pipelineId, opcaoId, corpo),
    // `invalidarStatus` já recarrega leads e quadros (`crmKeys.leads()` é o prefixo deles).
    onSettled: () => invalidarStatus(queryClient),
  });
}
