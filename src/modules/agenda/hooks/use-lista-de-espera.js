/**
 * @file Hooks TanStack Query da lista de espera (S3-B02): as entradas, remover e a configuração
 * dos avisos (só o DONO).
 */
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';

import {
  listarListaDeEspera,
  obterConfiguracaoDaListaDeEspera,
  removerDaListaDeEspera,
  salvarConfiguracaoDaListaDeEspera,
} from '../api/lista-de-espera.api';
import { agendaKeys } from '../query-keys';

/**
 * @param {{ estado: string, porPagina: number }} filtro
 */
export function useListaDeEspera({ estado, porPagina }) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: agendaKeys.listaDeEspera(estado, porPagina),
    queryFn: ({ signal }) => listarListaDeEspera(authApi, { estado, porPagina }, { signal }),
    placeholderData: keepPreviousData,
  });
}

export function useRemoverDaListaDeEspera() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (entradaId) => removerDaListaDeEspera(authApi, entradaId),
    onSettled: () => queryClient.invalidateQueries({ queryKey: agendaKeys.listasDeEspera() }),
  });
}

/** @param {{ enabled: boolean }} opcoes */
export function useConfiguracaoDaListaDeEspera({ enabled }) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: agendaKeys.configuracaoDaListaDeEspera(),
    queryFn: ({ signal }) => obterConfiguracaoDaListaDeEspera(authApi, { signal }),
    enabled,
    retry: false,
  });
}

export function useSalvarConfiguracaoDaListaDeEspera() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (corpo) => salvarConfiguracaoDaListaDeEspera(authApi, corpo),
    onSuccess: (resposta) =>
      queryClient.setQueryData(agendaKeys.configuracaoDaListaDeEspera(), resposta),
  });
}
