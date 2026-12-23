/**
 * @file Hooks TanStack Query das automações (S2-F01): gatilhos de etapa do funil, gravação, o
 * histórico das execuções e a decisão (aprovar ou descartar) das ações pendentes.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';

import {
  decidirExecucaoDeAutomacao,
  listarExecucoesDeAutomacao,
  obterGatilhosDoFunil,
  salvarGatilhosDoFunil,
} from '../api/automacoes.api';
import { MODULO_AUTOMACOES } from '../lib/automacoes-do-funil';
import { crmKeys } from '../query-keys';

const LIMITE_DO_HISTORICO = 20;

/** O módulo `automacoes` está contratado (sem `modulosAtivos` na sessão, conta como sim). */
export function useAutomacoesDisponiveis() {
  const { user } = useAuth();

  return podeVer({ moduleKey: MODULO_AUTOMACOES }, user);
}

/** @param {string} pipelineId */
export function useGatilhosDoFunil(pipelineId) {
  const { authApi } = useAuth();
  const disponivel = useAutomacoesDisponiveis();

  return useQuery({
    queryKey: crmKeys.gatilhosDoFunil(pipelineId),
    queryFn: ({ signal }) => obterGatilhosDoFunil(authApi, pipelineId, { signal }),
    enabled: disponivel && Boolean(pipelineId),
  });
}

/** `mutateAsync({ gatilhos, mensagensPorPessoaPorDia?, versaoAtual })`. @param {string} pipelineId */
export function useSalvarGatilhosDoFunil(pipelineId) {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (corpo) => salvarGatilhosDoFunil(authApi, pipelineId, corpo),
    onSuccess: (dados) => queryClient.setQueryData(crmKeys.gatilhosDoFunil(pipelineId), dados),
  });
}

/** As últimas execuções do funil (auditoria), as pendentes primeiro na tela. @param {string} pipelineId */
export function useExecucoesDoFunil(pipelineId) {
  const { authApi } = useAuth();
  const disponivel = useAutomacoesDisponiveis();
  const filtro = { pipelineId, limite: LIMITE_DO_HISTORICO };

  return useQuery({
    queryKey: crmKeys.execucoesDeAutomacao(filtro),
    queryFn: ({ signal }) => listarExecucoesDeAutomacao(authApi, filtro, { signal }),
    enabled: disponivel && Boolean(pipelineId),
  });
}

/** `mutate({ id, decisao: 'aprovar' | 'descartar' })`; recarrega o histórico. */
export function useDecidirExecucao() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, decisao }) => decidirExecucaoDeAutomacao(authApi, id, decisao),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: [...crmKeys.automacoes(), 'execucoes'] }),
  });
}
