/**
 * @file A resposta é a lista inteira: vira o cache. Mudar os dias muda quem está esfriando — a
 * lista e os leads abertos recarregam o `esfriando_desde`.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { temFeature } from '@/lib/acesso';

import { obterInatividade, salvarInatividade } from '../api/inatividade.api';
import { CRM_FEATURES } from '../constants';
import { crmKeys } from '../query-keys';

/**
 * Dias por status de um pipeline (B3; `null` = o padrão). Só busca com a
 * flag. Também alimenta a coluna "Esfria após" do editor de status, que
 * grava pela rota do pipeline e relê por aqui.
 *
 * @param {string | null} [pipelineId]
 */
export function useInatividade(pipelineId = null) {
  const { authApi, user } = useAuth();

  return useQuery({
    queryKey: crmKeys.inatividade(pipelineId),
    queryFn: ({ signal }) => obterInatividade(authApi, pipelineId, { signal }),
    enabled: temFeature(user, CRM_FEATURES.INATIVIDADE),
  });
}

/**
 * A resposta é a lista inteira: vira o cache. Mudar os dias muda quem está
 * esfriando — a lista e os leads abertos recarregam o `esfriando_desde`.
 */
export function useSalvarInatividade(pipelineId = null) {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (status) => salvarInatividade(authApi, pipelineId, status),
    onSuccess: (lista) => {
      queryClient.setQueryData(crmKeys.inatividade(pipelineId), lista);

      return Promise.all(
        [crmKeys.leads(), crmKeys.leadsAbertos()].map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      );
    },
  });
}
