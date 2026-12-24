/**
 * @file Equipe da empresa (U1): leitura da lista e do histórico, e uma gravação comum às ações.
 */
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';

import { listarEquipe, listarHistorico } from '../api/equipe.api';
import { comMensagemDaEquipe, listaDesatualizada } from '../lib/equipe';
import { equipeKeys } from '../query-keys';

/** @param {string} query */
export function useEquipe(query) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: equipeKeys.lista(query),
    queryFn: ({ signal }) => listarEquipe(authApi, query, { signal }),
    placeholderData: keepPreviousData,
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
