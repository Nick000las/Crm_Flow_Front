/**
 * @file Hooks TanStack Query das políticas do bot (S2-AJ05): leitura e gravação. Só o DONO lê e
 * grava (o back decide; aqui é só UX). A gravação guarda no cache a resposta confirmada pelo back.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';

import { definirPoliticas, obterPoliticas } from '../api/politicas.api';
import { ATENDIMENTO_FEATURES, PAPEIS_GESTAO_BOT } from '../constants';
import { atendimentoKeys } from '../query-keys';

/** Políticas do bot da empresa, só para o DONO com a flag `atendimento.ia`. */
export function usePoliticas() {
  const { authApi, user } = useAuth();

  return useQuery({
    queryKey: atendimentoKeys.politicasDoBot(),
    queryFn: ({ signal }) => obterPoliticas(authApi, { signal }),
    enabled: podeVer({ roles: PAPEIS_GESTAO_BOT, feature: ATENDIMENTO_FEATURES.IA }, user),
  });
}

/** `mutate(politicas)`: grava e põe no cache o que o back confirmou. */
export function useSalvarPoliticas() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (politicas) => definirPoliticas(authApi, politicas),
    onSuccess: (dados) => queryClient.setQueryData(atendimentoKeys.politicasDoBot(), dados),
  });
}
