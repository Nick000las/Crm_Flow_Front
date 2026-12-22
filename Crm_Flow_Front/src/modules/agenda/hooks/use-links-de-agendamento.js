/**
 * @file Hooks TanStack Query do link público de autoagendamento (S3-B01): a lista do dono e as
 * mutações de ligar, desligar e revogar, que releem a lista ao terminar.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';

import {
  desligarLinkDeAgendamento,
  ligarLinkDeAgendamento,
  listarLinksDeAgendamento,
  revogarLinkDeAgendamento,
} from '../api/links-de-agendamento.api';
import { agendaKeys } from '../query-keys';

/** Fica sob o prefixo do cadastro: mudar o cadastro relê também os links. */
const chaveDosLinks = () => [...agendaKeys.cadastro(), 'links-de-agendamento'];

/** @param {{ enabled?: boolean }} [opcoes] */
export function useLinksDeAgendamento({ enabled = true } = {}) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: chaveDosLinks(),
    queryFn: ({ signal }) => listarLinksDeAgendamento(authApi, { signal }),
    enabled,
  });
}

function useMutacaoDoLink(mutationFn) {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (variaveis) => mutationFn(authApi, variaveis),
    onSettled: () => queryClient.invalidateQueries({ queryKey: chaveDosLinks() }),
  });
}

export const useLigarLink = () => useMutacaoDoLink(ligarLinkDeAgendamento);
export const useDesligarLink = () => useMutacaoDoLink(desligarLinkDeAgendamento);
export const useRevogarLink = () => useMutacaoDoLink(revogarLinkDeAgendamento);
