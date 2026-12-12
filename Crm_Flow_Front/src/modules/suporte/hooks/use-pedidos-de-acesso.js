/**
 * @file `GET /impersonacoes` do DONO, relido a cada 30 s: um pedido pendente expira sozinho e uma
 * sessão aprovada acaba no horário.
 */
import { useQuery } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';

import { listarPedidosDeAcesso } from '../api/suporte.api';

export const suporteKeys = Object.freeze({ pedidos: ['suporte', 'impersonacoes'] });

export function usePedidosDeAcesso() {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: suporteKeys.pedidos,
    queryFn: ({ signal }) => listarPedidosDeAcesso(authApi, { signal }),
    refetchInterval: 30_000,
  });
}
