/**
 * @file Quadros abríveis para o Dashboard, sem depender do tempo real do Kanban: o Dashboard é
 * só um ponto de partida e recarrega ao voltar para a tela.
 */
import { useQuery } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { quadrosDaGaleria } from '@/modules/kanban/lib/board-modo';

import { listarQuadros } from '../api/dashboard.api';
import { inicioKeys } from '../query-keys';

/** @param {boolean} enabled só busca quando o módulo Kanban está visível */
export function useQuadrosDoDashboard(enabled) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: inicioKeys.quadros(),
    queryFn: async ({ signal }) => quadrosDaGaleria(await listarQuadros(authApi, { signal })),
    enabled,
  });
}
