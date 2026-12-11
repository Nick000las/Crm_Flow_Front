/**
 * @file Página da lista de Negócios. `keepPreviousData` mantém a página anterior na tela durante
 * a troca (filtro, ordem, página), em vez de piscar o skeleton. Fica dentro do prefixo
 * `crmKeys.leads()`: o que muda uma oportunidade recarrega a lista junto.
 */
import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';

import { listarNegocios } from '../api/negocios.api';
import { crmKeys } from '../query-keys';

/**
 * @param {Record<string, string | number> | null} consulta  `null` adia a leitura
 */
export function useNegocios(consulta) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: crmKeys.negocios(consulta),
    queryFn: ({ signal }) => listarNegocios(authApi, /** @type {any} */ (consulta), { signal }),
    enabled: consulta !== null,
    placeholderData: keepPreviousData,
  });
}
