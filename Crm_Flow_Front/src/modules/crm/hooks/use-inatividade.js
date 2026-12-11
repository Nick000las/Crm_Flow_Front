/**
 * @file Leitura dos dias por etapa de um funil (`crm.inatividade`) para o resumo de Configurações
 * → Inatividade. Desde a S2-010 o front não grava por aqui: os dias se editam no editor de funil,
 * que grava pela rota de status e invalida `crmKeys.inatividades()`.
 */
import { useQuery } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { temFeature } from '@/lib/acesso';

import { obterInatividade } from '../api/inatividade.api';
import { CRM_FEATURES } from '../constants';
import { crmKeys } from '../query-keys';

/**
 * Dias por etapa de um funil (B3; `null` = o padrão). Só busca com a flag. Alimenta o resumo
 * somente leitura de Configurações → Inatividade.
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
