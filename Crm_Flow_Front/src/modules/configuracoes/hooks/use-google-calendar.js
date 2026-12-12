/**
 * @file Hooks TanStack Query do cartão Google Calendar: estado da conexão, calendários, recursos
 * da agenda, conectar/desconectar, vínculo por recurso e reprocesso das falhas.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';

import {
  desconectarGoogle,
  desvincularCalendario,
  iniciarConexaoGoogle,
  listarCalendariosGoogle,
  listarRecursosDaAgenda,
  obterEstadoGoogle,
  reprocessarSincronizacao,
  vincularCalendario,
} from '../api/google-calendar.api';
import { configuracoesKeys } from '../query-keys';

export function useEstadoGoogle() {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: configuracoesKeys.googleEstado(),
    queryFn: ({ signal }) => obterEstadoGoogle(authApi, { signal }),
  });
}

/** Só busca quando a conexão está ativa; 409 `reautorizar` não deve repetir sozinho. */
export function useCalendariosGoogle(enabled) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: configuracoesKeys.googleCalendarios(),
    queryFn: ({ signal }) => listarCalendariosGoogle(authApi, { signal }),
    enabled,
    retry: false,
  });
}

export function useRecursosDaAgenda(enabled) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: configuracoesKeys.googleRecursos(),
    queryFn: ({ signal }) => listarRecursosDaAgenda(authApi, { signal }),
    enabled,
  });
}

/** `mutate()` devolve `{ url }`; quem chama navega até o Google. */
export function useConectarGoogle() {
  const { authApi } = useAuth();

  return useMutation({ mutationFn: () => iniciarConexaoGoogle(authApi) });
}

function useRelerEstado() {
  const queryClient = useQueryClient();

  return () => queryClient.invalidateQueries({ queryKey: ['configuracoes', 'google-calendar'] });
}

export function useDesconectarGoogle() {
  const { authApi } = useAuth();
  const reler = useRelerEstado();

  return useMutation({ mutationFn: () => desconectarGoogle(authApi), onSuccess: reler });
}

/** `mutate({ recursoId, calendarioId })`. */
export function useVincularCalendario() {
  const { authApi } = useAuth();
  const reler = useRelerEstado();

  return useMutation({
    mutationFn: ({ recursoId, calendarioId }) =>
      vincularCalendario(authApi, recursoId, calendarioId),
    onSuccess: reler,
  });
}

/** `mutate({ recursoId })`. */
export function useDesvincularCalendario() {
  const { authApi } = useAuth();
  const reler = useRelerEstado();

  return useMutation({
    mutationFn: ({ recursoId }) => desvincularCalendario(authApi, recursoId),
    onSuccess: reler,
  });
}

export function useReprocessarSincronizacao() {
  const { authApi } = useAuth();
  const reler = useRelerEstado();

  return useMutation({ mutationFn: () => reprocessarSincronizacao(authApi), onSuccess: reler });
}
