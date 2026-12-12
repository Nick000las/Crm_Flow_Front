/**
 * @file `GET /legal/pendencias` para o aviso de termos agendados no app.
 */
import { useQuery } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';

import { buscarPendenciasLegais } from '../api/legal.api';

export const legalKeys = Object.freeze({ pendencias: ['legal', 'pendencias'] });

export function usePendenciasLegais() {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: legalKeys.pendencias,
    queryFn: ({ signal }) => buscarPendenciasLegais(authApi, { signal }),
    staleTime: 5 * 60 * 1000,
  });
}
