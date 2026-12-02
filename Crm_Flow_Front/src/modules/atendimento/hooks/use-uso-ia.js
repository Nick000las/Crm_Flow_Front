/**
 * @file Hook TanStack Query para consultar o uso mensal de IA do tenant com `keepPreviousData`.
 */
import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';

import { obterUsoIa } from '../api/uso-ia.api';
import { ATENDIMENTO_FEATURES, PAPEIS_CANAIS } from '../constants';
import { atendimentoKeys } from '../query-keys';

/**
 * Uso de IA do mês. Busca com a flag e o papel de gestão; o módulo fica de
 * fora de propósito, para o 403 `MODULE_NOT_ENABLED` chegar à página.
 *
 * @param {string | null} mes `AAAA-MM`; `null` = mês atual
 */
export function useUsoIa(mes) {
  const { authApi, user } = useAuth();

  return useQuery({
    queryKey: atendimentoKeys.usoIa(mes),
    queryFn: ({ signal }) => obterUsoIa(authApi, mes, { signal }),
    enabled: podeVer({ roles: PAPEIS_CANAIS, feature: ATENDIMENTO_FEATURES.IA }, user),
    placeholderData: keepPreviousData,
  });
}
