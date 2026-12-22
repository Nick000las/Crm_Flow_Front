/** @file Hooks do expurgo das conversas antigas (S3-F03). O papel aqui é só UX: o back confere. */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';

import {
  definirExpurgo,
  listarExecucoesDoExpurgo,
  obterExpurgo,
  simularExpurgo,
} from '../api/expurgo.api';
import { podeVerExpurgo } from '../lib/expurgo';
import { atendimentoKeys } from '../query-keys';

export function useExpurgo() {
  const { authApi, user } = useAuth();

  return useQuery({
    queryKey: atendimentoKeys.expurgoConfig(),
    queryFn: ({ signal }) => obterExpurgo(authApi, { signal }),
    enabled: podeVerExpurgo(user),
  });
}

export function useExecucoesDoExpurgo() {
  const { authApi, user } = useAuth();

  return useQuery({
    queryKey: atendimentoKeys.expurgoExecucoes(),
    queryFn: ({ signal }) => listarExecucoesDoExpurgo(authApi, { signal }),
    enabled: podeVerExpurgo(user),
  });
}

/** `mutate({ ligado, mesesConversa, mesesMidia })` (só DONO). */
export function useDefinirExpurgo() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (corpo) => definirExpurgo(authApi, corpo),
    onSuccess: (dados) => queryClient.setQueryData(atendimentoKeys.expurgoConfig(), dados),
  });
}

/** `mutate({ mesesConversa, mesesMidia })` (só DONO). */
export function useSimularExpurgo() {
  const { authApi } = useAuth();

  return useMutation({ mutationFn: (prazos) => simularExpurgo(authApi, prazos) });
}
