/**
 * @file `GET /onboarding` para a página do guia. Sempre recarrega ao montar: o estado dos itens
 * muda nas outras telas do app.
 */
import { useQuery } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';

import { buscarGuia } from '../api/onboarding.api';

export const guiaKeys = Object.freeze({ guia: ['onboarding'] });

export function useGuia() {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: guiaKeys.guia,
    queryFn: ({ signal }) => buscarGuia(authApi, { signal }),
    staleTime: 0,
    refetchOnMount: 'always',
  });
}
