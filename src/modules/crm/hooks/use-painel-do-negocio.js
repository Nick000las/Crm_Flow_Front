/**
 * @file Leitura do painel do negócio (S2-013): a oportunidade, a pessoa, a próxima tarefa e o
 * histórico recente numa chamada só. Fica dentro do prefixo `crmKeys.leads()`: o que muda uma
 * oportunidade recarrega o painel junto.
 */
import { useQuery } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';

import { buscarPainelDoNegocio } from '../api/oportunidades.api';
import { crmKeys } from '../query-keys';

/** @param {string | undefined} id */
export function usePainelDoNegocio(id) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: crmKeys.painelDoNegocio(id),
    queryFn: ({ signal }) => buscarPainelDoNegocio(authApi, id, { signal }),
    enabled: Boolean(id),
  });
}
