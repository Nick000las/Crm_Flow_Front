/**
 * @file Hooks TanStack Query da autonomia do bot (S2-A08/S2-A10): leitura, mudança de nível e do
 * modo observação com atualização otimista, teto de desconto e histórico de mudanças.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';

import {
  definirAutonomia,
  definirObservacao,
  definirTetoDeDesconto,
  listarHistoricoDeAutonomia,
  obterAutonomia,
  obterMetricasDeAprovacao,
} from '../api/autonomia.api';
import { ATENDIMENTO_FEATURES, PAPEIS_PERSONA } from '../constants';
import { aplicarAutonomia, aplicarObservacao } from '../lib/autonomia';
import { atendimentoKeys } from '../query-keys';

/** DONO e MASTER leem; só DONO grava (o back decide, aqui é só UX). */
function usePodeLer() {
  const { user } = useAuth();

  return podeVer({ roles: PAPEIS_PERSONA, feature: ATENDIMENTO_FEATURES.IA }, user);
}

/**
 * Ações, observação e teto. Usa a MESMA chave que o catálogo das rotinas (mesma URL), então as duas
 * telas dividem o cache.
 */
export function useAutonomia() {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: atendimentoKeys.ferramentasDoBot(),
    queryFn: ({ signal }) => obterAutonomia(authApi, { signal }),
    enabled: usePodeLer(),
  });
}

/** Últimas mudanças de nível. Opcional na tela: a falha não derruba o resto. */
export function useHistoricoDeAutonomia(limite = 20, { enabled = true } = {}) {
  const { authApi } = useAuth();
  const podeLer = usePodeLer();

  return useQuery({
    queryKey: [...atendimentoKeys.autonomiaHistorico(), limite],
    queryFn: ({ signal }) => listarHistoricoDeAutonomia(authApi, { limite, signal }),
    enabled: podeLer && enabled,
  });
}

/** Guarda no cache o que o back confirmou e relê o histórico. */
function useAoGravar() {
  const queryClient = useQueryClient();

  return (dados) => {
    queryClient.setQueryData(atendimentoKeys.ferramentasDoBot(), dados);
    queryClient.invalidateQueries({ queryKey: atendimentoKeys.autonomiaHistorico() });
  };
}

/**
 * `mutate({ nome, autonomia, anterior })`. A tela muda na hora; se o back recusar, só aquela ação
 * volta ao nível `anterior` (as outras seguem como estão).
 */
export function useDefinirAutonomia() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();
  const aoGravar = useAoGravar();
  const chave = atendimentoKeys.ferramentasDoBot();

  return useMutation({
    mutationFn: ({ nome, autonomia }) => definirAutonomia(authApi, nome, autonomia),
    onMutate: async ({ nome, autonomia }) => {
      await queryClient.cancelQueries({ queryKey: chave });
      queryClient.setQueryData(chave, (atual) => aplicarAutonomia(atual, nome, autonomia));
    },
    onError: (_erro, { nome, anterior }) => {
      queryClient.setQueryData(chave, (atual) => aplicarAutonomia(atual, nome, anterior));
    },
    onSuccess: aoGravar,
  });
}

/** `mutate({ ligado, anterior })`, no mesmo esquema do nível. */
export function useDefinirObservacao() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();
  const aoGravar = useAoGravar();
  const chave = atendimentoKeys.ferramentasDoBot();

  return useMutation({
    mutationFn: ({ ligado }) => definirObservacao(authApi, ligado),
    onMutate: async ({ ligado }) => {
      await queryClient.cancelQueries({ queryKey: chave });
      queryClient.setQueryData(chave, (atual) => aplicarObservacao(atual, ligado));
    },
    onError: (_erro, { anterior }) => {
      queryClient.setQueryData(chave, (atual) => aplicarObservacao(atual, anterior));
    },
    onSuccess: aoGravar,
  });
}

/** `mutate({ percentualMaximo, porProduto? })`. Sem otimismo: o formulário mostra o erro do back. */
export function useDefinirTetoDeDesconto() {
  const { authApi } = useAuth();
  const aoGravar = useAoGravar();

  return useMutation({
    mutationFn: (corpo) => definirTetoDeDesconto(authApi, corpo),
    onSuccess: aoGravar,
  });
}

/**
 * A taxa de aprovação sem edição por ação (S2-A15). Opcional na tela: a falha não derruba o resto.
 * Relida quando uma sugestão é aprovada ou rejeitada (mesma chave-base, sob `ferramentasMetricas`).
 */
export function useMetricasDeAprovacao(dias = 30) {
  const { authApi } = useAuth();
  const podeLer = usePodeLer();

  return useQuery({
    queryKey: [...atendimentoKeys.ferramentasMetricas(), dias],
    queryFn: ({ signal }) => obterMetricasDeAprovacao(authApi, { dias, signal }),
    enabled: podeLer,
  });
}
