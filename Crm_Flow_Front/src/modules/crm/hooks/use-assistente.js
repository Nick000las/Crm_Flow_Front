/**
 * @file Hooks TanStack Query das ações do Assistente (`crm.assistente`, DONO/MASTER).
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';
import { ROLES } from '@/lib/roles';

import {
  obterAcoesDoAssistente,
  obterDestinosDoAssistente,
  obterEtapaDoAceite,
  removerDestinoDoAssistente,
  salvarAcoesDoAssistente,
  salvarDestinoDoAssistente,
  salvarEtapaDoAceite,
} from '../api/assistente.api';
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

/** Destino da oportunidade por ação (S1-B08). Mesma regra de acesso das ações. */
export function useDestinosDoAssistente() {
  const { authApi, user } = useAuth();

  return useQuery({
    queryKey: crmKeys.assistenteDestinos(),
    queryFn: ({ signal }) => obterDestinosDoAssistente(authApi, { signal }),
    enabled: podeVer({ feature: CRM_FEATURES.ASSISTENTE, roles: PAPEIS_GESTAO }, user),
  });
}

/** A resposta é a lista inteira: vira o cache. */
export function useSalvarDestinoDoAssistente() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ acao, corpo }) => salvarDestinoDoAssistente(authApi, acao, corpo),
    onSuccess: (lista) => queryClient.setQueryData(crmKeys.assistenteDestinos(), lista),
  });
}

/** Tirar o destino também responde a lista inteira. */
export function useRemoverDestinoDoAssistente() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (acao) => removerDestinoDoAssistente(authApi, acao),
    onSuccess: (lista) => queryClient.setQueryData(crmKeys.assistenteDestinos(), lista),
  });
}

/**
 * Etapa do aceite do orçamento por funil (S2-D04). A rota genérica da configuração só atende o
 * DONO (o MASTER não lê): só busca para ele, com `crm.orcamentos`.
 */
export function useEtapaDoAceite() {
  const { authApi, user } = useAuth();

  return useQuery({
    queryKey: crmKeys.assistenteEtapaDoAceite(),
    queryFn: ({ signal }) => obterEtapaDoAceite(authApi, { signal }),
    enabled: podeVer({ feature: CRM_FEATURES.ORCAMENTOS, roles: [ROLES.DONO] }, user),
  });
}

/** A resposta é a configuração gravada (com a versão nova): vira o cache. */
export function useSalvarEtapaDoAceite() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (corpo) => salvarEtapaDoAceite(authApi, corpo),
    onSuccess: (config) => queryClient.setQueryData(crmKeys.assistenteEtapaDoAceite(), config),
  });
}
