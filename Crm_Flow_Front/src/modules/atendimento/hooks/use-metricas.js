/**
 * @file Hook TanStack Query dos números do atendimento, mantendo o painel anterior na troca de período.
 */
import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';

import { obterMetricas } from '../api/metricas.api';
import { ATENDIMENTO_FEATURES, PAPEIS_CANAIS } from '../constants';
import { atendimentoKeys } from '../query-keys';

/**
 * Números do período. O módulo fica de fora de propósito (como no uso de IA): sem ele, o 403
 * chega à página, que mostra `AcessoIndisponivel`.
 *
 * @param {{ de: string | null, ate: string | null, canalId: string | null }} filtros
 */
export function useMetricas(filtros) {
  const { authApi, user } = useAuth();

  return useQuery({
    queryKey: atendimentoKeys.metricas(filtros),
    queryFn: ({ signal }) => obterMetricas(authApi, filtros, { signal }),
    enabled: podeVer({ roles: PAPEIS_CANAIS, feature: ATENDIMENTO_FEATURES.INBOX }, user),
    placeholderData: keepPreviousData,
  });
}
