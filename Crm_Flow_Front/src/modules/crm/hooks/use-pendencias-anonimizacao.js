/**
 * @file Hook TanStack Query para buscar pendências de anonimização LGPD para perfis de gestão.
 */
import { useQuery } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';

import { listarPendenciasDeAnonimizacao } from '../api/anonimizacoes.api';
import { PAPEIS_GESTAO } from '../constants';
import { crmKeys } from '../query-keys';

/**
 * Pendências de anonimização, só para gestão. O erro (403 do MASTER sem
 * empresa escolhida, rede) não vira tela: o cartão só some.
 */
export function usePendenciasAnonimizacao() {
  const { authApi, user } = useAuth();

  return useQuery({
    queryKey: crmKeys.anonimizacoesPendentes(),
    queryFn: ({ signal }) => listarPendenciasDeAnonimizacao(authApi, { signal }),
    enabled: podeVer({ roles: PAPEIS_GESTAO }, user),
    retry: false,
  });
}
