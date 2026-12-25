/**
 * @file Equipe da empresa (U1): leitura da lista e do histórico, e uma gravação comum às ações.
 */
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';

import { listarEquipe, listarHistorico, listarPessoas, verEmAberto } from '../api/equipe.api';
import { comMensagemDaEquipe, listaDesatualizada } from '../lib/equipe';
import { intervaloDaLista } from '../lib/transferencia';
import { equipeKeys } from '../query-keys';

/** @param {string} query */
export function useEquipe(query) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: equipeKeys.lista(query),
    queryFn: ({ signal }) => listarEquipe(authApi, query, { signal }),
    placeholderData: keepPreviousData,
    // Só enquanto houver transferência em andamento.
    refetchInterval: ({ state }) => intervaloDaLista(state.data?.itens),
  });
}

/** @param {string} query */
export function useHistoricoDaEquipe(query) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: equipeKeys.historico(query),
    queryFn: ({ signal }) => listarHistorico(authApi, query, { signal }),
    placeholderData: keepPreviousData,
    // Muda a cada ação da outra aba, e das outras pessoas.
    staleTime: 0,
  });
}

/** Todas as pessoas de uma situação (`''`: a equipe inteira). @param {string} situacao @param {{ enabled: boolean }} opcoes */
export function usePessoas(situacao, { enabled }) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: equipeKeys.pessoas(situacao),
    queryFn: ({ signal }) => listarPessoas(authApi, situacao, { signal }),
    enabled,
  });
}

/** O que ficou com quem já saiu, para a lista. @param {import('../api/equipe.api').Pessoa} pessoa @param {{ enabled: boolean }} opcoes */
export function useEmAberto({ id, transferencia }, { enabled }) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: equipeKeys.emAberto(id, transferencia?.pedidaEm ?? null),
    queryFn: ({ signal }) => verEmAberto(authApi, id, { signal }),
    enabled,
  });
}

/** O mesmo, para o diálogo: sempre a conta de agora, nunca a guardada. @param {string} id */
export function useEmAbertoAgora(id) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: equipeKeys.emAbertoAgora(id),
    queryFn: ({ signal }) => verEmAberto(authApi, id, { signal }),
    gcTime: 0,
  });
}

/**
 * @template T, R
 * @param {(authApi: import('../api/equipe.api').AuthApi, dados: T) => Promise<R>} enviar
 */
export function useAcaoDaEquipe(enviar) {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();
  // Sem chave: nomes e responsáveis aparecem em todos os módulos. Só o que está na tela é relido.
  const reler = () => queryClient.invalidateQueries();

  return useMutation({
    mutationFn: async (dados) => {
      try {
        return await enviar(authApi, dados);
      } catch (erro) {
        throw comMensagemDaEquipe(erro);
      }
    },
    onSuccess: () => void reler(),
    onError: (erro) => {
      if (listaDesatualizada(erro)) {
        void reler();
      }
    },
  });
}
