/**
 * @file A resposta é a matriz inteira: vira o cache; os campos do lead mudam de `acesso`.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';
import { ACCESS_ERROR_CODES, toApiError } from '@/services/api';

import { obterPermissoes, salvarPermissoes } from '../api/permissoes.api';
import { CRM_FEATURES, PAPEIS_GESTAO } from '../constants';
import { crmKeys } from '../query-keys';

/**
 * Matriz de permissões. Só busca para gestão e com `crm.permissoes` ou
 * `crm.assistente` (cada flag é uma coluna em `papeis`).
 */
export function usePermissoes() {
  const { authApi, user } = useAuth();

  return useQuery({
    queryKey: crmKeys.permissoes(),
    queryFn: ({ signal }) => obterPermissoes(authApi, { signal }),
    enabled: podeVer(
      {
        algumaFeature: [CRM_FEATURES.PERMISSOES, CRM_FEATURES.ASSISTENTE],
        roles: PAPEIS_GESTAO,
      },
      user,
    ),
  });
}

/** A resposta é a matriz inteira: vira o cache; os campos do lead mudam de `acesso`. */
export function useSalvarPermissoes() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (porPapel) => salvarPermissoes(authApi, porPapel),
    onSuccess: (config) => {
      queryClient.setQueryData(crmKeys.permissoes(), config);
      queryClient.invalidateQueries({ queryKey: crmKeys.campos() });
    },
    // 403 FEATURE_NOT_ENABLED: a flag de uma coluna foi desligada depois de
    // a tela abrir. Nada foi gravado; recarregar tira a coluna.
    onError: (erro) => {
      if (toApiError(erro).code === ACCESS_ERROR_CODES.FEATURE_NOT_ENABLED) {
        queryClient.invalidateQueries({ queryKey: crmKeys.permissoes() });
      }
    },
  });
}
