/**
 * @file Hooks TanStack Query da tela da agenda (S2-B03): o quadro por período e recurso, a busca
 * de pessoa para o "Novo agendamento" e as mutações (agendar, remarcar e cancelar), que sempre
 * relêem o quadro e os horários livres: mesmo na recusa (409), a grade mostra o que mudou.
 */
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';

import { cancelarComMotivo, obterQuadro } from '../api/quadro.api';
import { agendar, remarcarReserva } from '../api/reservas.api';
import { agendaKeys } from '../query-keys';

/** Quanto tempo a grade espera antes de reler sozinha (outra pessoa pode ter agendado). */
const RELER_A_CADA_MS = 60_000;
const MINIMO_DA_BUSCA = 2;
const RESULTADOS_DA_BUSCA = 8;

/**
 * O quadro da janela. A lista anterior fica à vista enquanto a nova chega (sem piscar a grade
 * ao navegar) e a grade relê sozinha de minuto em minuto e ao voltar para a aba.
 *
 * @param {{ data: string, dias: number, recursoId?: string }} janela
 * @param {{ enabled?: boolean }} [opcoes]
 */
export function useQuadro({ data, dias, recursoId }, { enabled = true } = {}) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: agendaKeys.quadro(data, dias, recursoId),
    queryFn: ({ signal }) => obterQuadro(authApi, { data, dias, recursoId }, { signal }),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 0,
    refetchInterval: RELER_A_CADA_MS,
  });
}

/**
 * Busca de pessoa do CRM por nome, e-mail ou telefone (a mesma busca da lista de leads).
 *
 * @param {string} termo
 */
export function useBuscaDePessoas(termo) {
  const { authApi } = useAuth();
  const busca = termo.trim();

  return useQuery({
    queryKey: agendaKeys.pessoas(busca),
    queryFn: ({ signal }) =>
      authApi.post(
        '/crm/leads/search',
        { busca, paginacao: { pagina: 1, tamanho: RESULTADOS_DA_BUSCA } },
        { signal },
      ),
    enabled: busca.length >= MINIMO_DA_BUSCA,
    placeholderData: keepPreviousData,
  });
}

/** Relê o quadro, os horários livres e os agendamentos da pessoa. */
function useRecarregarAgenda() {
  const queryClient = useQueryClient();

  return (pessoaId) =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: agendaKeys.quadros() }),
      queryClient.invalidateQueries({ queryKey: ['agenda', 'horarios'] }),
      pessoaId
        ? queryClient.invalidateQueries({ queryKey: agendaKeys.reservasDaPessoa(pessoaId) })
        : null,
    ]);
}

/** Agenda à mão: a reserva nasce CONFIRMADA, de origem `equipe`. */
export function useAgendarNaAgenda() {
  const { authApi } = useAuth();
  const recarregar = useRecarregarAgenda();

  return useMutation({
    mutationFn: (corpo) => agendar(authApi, corpo),
    onSettled: (_dados, _erro, corpo) => recarregar(corpo.pessoaId),
  });
}

/** Remarca mantendo recurso e duração. */
export function useRemarcarNaAgenda() {
  const { authApi } = useAuth();
  const recarregar = useRecarregarAgenda();

  return useMutation({
    mutationFn: ({ reserva, inicio }) => remarcarReserva(authApi, reserva.id, inicio),
    onSettled: (_dados, _erro, { reserva }) => recarregar(reserva.pessoaId),
  });
}

/** Cancela com o motivo (`cliente` ou `equipe`). */
export function useCancelarNaAgenda() {
  const { authApi } = useAuth();
  const recarregar = useRecarregarAgenda();

  return useMutation({
    mutationFn: ({ reserva, motivo }) => cancelarComMotivo(authApi, reserva.id, motivo),
    onSettled: (_dados, _erro, { reserva }) => recarregar(reserva.pessoaId),
  });
}
