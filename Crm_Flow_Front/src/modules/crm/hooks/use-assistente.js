/**
 * @file Hooks TanStack Query das ações do Assistente (`crm.assistente`, DONO/MASTER).
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';

import { obterAcoesDoAssistente, salvarAcoesDoAssistente } from '../api/assistente.api';
import { CRM_FEATURES, PAPEIS_GESTAO } from '../constants';
import { crmKeys } from '../query-keys';

/** Ações do Assistente. Só busca com `crm.assistente` e para gestão. */
export function useAcoesDoAssistente() {
  const { authApi, user } = useAuth();

  return useQuery({
    queryKey: crmKeys.assistenteAcoes(),
    queryFn: ({ signal }) => obterAcoesDoAssistente(authApi, { signal }),
    enabled: podeVer({ feature: CRM_FEATURES.ASSISTENTE, roles: PAPEIS_GESTAO }, user),
  });
}

/** A resposta é o estado inteiro: vira o cache. */
export function useSalvarAcoesDoAssistente() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (acoes) => salvarAcoesDoAssistente(authApi, acoes),
    onSuccess: (config) => queryClient.setQueryData(crmKeys.assistenteAcoes(), config),
  });
}
