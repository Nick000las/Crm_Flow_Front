/**
 * @file Consultas da página de status: estado atual e histórico, relidos a cada minuto (o back
 * guarda em cache por 30 s), e o incidente aberto na página própria.
 */
import { useQuery } from '@tanstack/react-query';

import { obterHistorico, obterIncidente, obterStatus } from '../api/status.api';

const UM_MINUTO = 60_000;

export const statusKeys = Object.freeze({
  atual: ['status', 'atual'],
  historico: ['status', 'historico'],
  incidente: (id) => ['status', 'incidente', id],
});

export function useStatusAtual() {
  return useQuery({
    queryKey: statusKeys.atual,
    queryFn: ({ signal }) => obterStatus({ signal }),
    refetchInterval: UM_MINUTO,
  });
}

export function useHistoricoDoStatus() {
  return useQuery({
    queryKey: statusKeys.historico,
    queryFn: ({ signal }) => obterHistorico({ signal }),
    refetchInterval: 5 * UM_MINUTO,
  });
}

/** @param {string} id */
export function useIncidente(id) {
  return useQuery({
    queryKey: statusKeys.incidente(id),
    queryFn: ({ signal }) => obterIncidente(id, { signal }),
    enabled: Boolean(id),
    refetchInterval: UM_MINUTO,
  });
}
