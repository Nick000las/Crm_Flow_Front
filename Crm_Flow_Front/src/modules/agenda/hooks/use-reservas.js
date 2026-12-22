/**
 * @file Hooks TanStack Query da agenda na ficha e no painel da conversa (S2-B08): os agendamentos
 * da pessoa, as listas de apoio do "Agendar", os horários livres e as mutações (agendar,
 * remarcar e cancelar), que relêem os agendamentos da pessoa.
 */
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';

import {
  agendar,
  cancelarReserva,
  listarHorariosLivres,
  listarRecursos,
  listarReservasDaOportunidade,
  listarReservasDaPessoa,
  listarServicos,
  remarcarReserva,
} from '../api/reservas.api';
import { LIMITE_DE_AGENDAMENTOS, POR_PAGINA_DE_APOIO } from '../constants';
import { agendaDisponivel } from '../lib/agendamentos';
import { agendaKeys } from '../query-keys';

/** Pode ver e usar a agenda (módulo contratado + flag), pelo usuário da sessão. */
export function useAgendaDisponivel() {
  const { user } = useAuth();

  return agendaDisponivel(user);
}

/**
 * Próximos agendamentos e histórico da pessoa. Só busca com a agenda disponível: sem o módulo
 * contratado, nem a chamada sai.
 *
 * @param {string | null | undefined} pessoaId
 * @param {{ enabled?: boolean }} [opcoes]
 */
export function useReservasDaPessoa(pessoaId, { enabled = true } = {}) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: agendaKeys.reservasDaPessoa(pessoaId),
    queryFn: ({ signal }) =>
      listarReservasDaPessoa(authApi, pessoaId, { limite: LIMITE_DE_AGENDAMENTOS }, { signal }),
    enabled: Boolean(pessoaId) && enabled,
  });
}

/**
 * Agendamentos vinculados ao negócio (S3-A02), para o painel dele.
 *
 * @param {string} oportunidadeId
 */
export function useReservasDaOportunidade(oportunidadeId) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: agendaKeys.reservasDaOportunidade(oportunidadeId),
    queryFn: ({ signal }) =>
      listarReservasDaOportunidade(
        authApi,
        oportunidadeId,
        { limite: LIMITE_DE_AGENDAMENTOS },
        { signal },
      ),
    enabled: Boolean(oportunidadeId),
  });
}

/** @param {{ enabled?: boolean }} [opcoes] */
export function useRecursosDaAgenda({ enabled = true } = {}) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: agendaKeys.recursos(),
    queryFn: ({ signal }) =>
      listarRecursos(authApi, { porPagina: POR_PAGINA_DE_APOIO }, { signal }),
    enabled,
  });
}

/** @param {{ enabled?: boolean }} [opcoes] */
export function useServicosDaAgenda({ enabled = true } = {}) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: agendaKeys.servicos(),
    queryFn: ({ signal }) =>
      listarServicos(authApi, { porPagina: POR_PAGINA_DE_APOIO }, { signal }),
    enabled,
  });
}

/**
 * Horários livres do recurso para o serviço na janela. Sem cache velho entre janelas:
 * `staleTime: 0` (um horário pode ter sido ocupado) e a lista anterior fica à vista enquanto
 * a nova chega.
 *
 * @param {{ recursoId: string, servicoId: string, de: string, ate: string }} filtro
 */
export function useHorariosLivres({ recursoId, servicoId, de, ate }) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: agendaKeys.horarios(recursoId, servicoId, `${de}|${ate}`),
    queryFn: ({ signal }) =>
      listarHorariosLivres(authApi, recursoId, { servicoId, de, ate }, { signal }),
    enabled: Boolean(recursoId && servicoId),
    placeholderData: keepPreviousData,
    staleTime: 0,
  });
}

/**
 * Relê os agendamentos da pessoa e os horários (um horário novo ou liberado muda a lista).
 * Atividades e histórico do CRM mudam junto: o back deixa uma atividade na linha do tempo.
 */
function useRecarregar(pessoaId) {
  const queryClient = useQueryClient();

  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: agendaKeys.reservasDaPessoa(pessoaId) }),
      queryClient.invalidateQueries({ queryKey: ['agenda', 'horarios'] }),
      queryClient.invalidateQueries({ queryKey: ['crm', 'atividades', pessoaId] }),
      queryClient.invalidateQueries({ queryKey: ['crm', 'historico', pessoaId] }),
    ]);
}

/** @param {string} pessoaId */
export function useAgendar(pessoaId) {
  const { authApi } = useAuth();
  const recarregar = useRecarregar(pessoaId);

  return useMutation({
    mutationFn: (corpo) => agendar(authApi, { pessoaId, ...corpo }),
    onSettled: recarregar,
  });
}

/** @param {string} pessoaId */
export function useRemarcarReserva(pessoaId) {
  const { authApi } = useAuth();
  const recarregar = useRecarregar(pessoaId);

  return useMutation({
    mutationFn: ({ reservaId, inicio }) => remarcarReserva(authApi, reservaId, inicio),
    onSettled: recarregar,
  });
}

/** @param {string} pessoaId */
export function useCancelarReserva(pessoaId) {
  const { authApi } = useAuth();
  const recarregar = useRecarregar(pessoaId);

  return useMutation({
    mutationFn: (reservaId) => cancelarReserva(authApi, reservaId),
    onSettled: recarregar,
  });
}
