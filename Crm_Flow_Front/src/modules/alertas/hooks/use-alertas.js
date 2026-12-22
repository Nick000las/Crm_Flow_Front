/**
 * @file Alertas da equipe (Negócio M8.3): leitura e escrita da configuração do DONO e a
 * preferência do resumo diário de quem está logado.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';

import {
  criarAlerta,
  editarAlerta,
  excluirAlerta,
  listarAlertas,
  obterPreferencia,
  salvarPreferencia,
} from '../api/alertas.api';
import { listaDesatualizada } from '../lib/alertas';
import { alertasKeys } from '../query-keys';

export function useAlertas() {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: alertasKeys.lista(),
    queryFn: ({ signal }) => listarAlertas(authApi, { signal }),
  });
}

function useMutacaoDeAlertas(mutationFn) {
  const queryClient = useQueryClient();
  const reler = () => queryClient.invalidateQueries({ queryKey: alertasKeys.lista() });

  return useMutation({
    mutationFn,
    onSuccess: reler,
    onError: (erro) => (listaDesatualizada(erro) ? reler() : undefined),
  });
}

export function useCriarAlerta() {
  const { authApi } = useAuth();

  return useMutacaoDeAlertas((corpo) => criarAlerta(authApi, corpo));
}

export function useEditarAlerta() {
  const { authApi } = useAuth();

  return useMutacaoDeAlertas(({ id, parcial }) => editarAlerta(authApi, id, parcial));
}

export function useExcluirAlerta() {
  const { authApi } = useAuth();

  return useMutacaoDeAlertas((id) => excluirAlerta(authApi, id));
}

export function usePreferenciaDeResumo() {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: alertasKeys.preferencia(),
    queryFn: ({ signal }) => obterPreferencia(authApi, { signal }),
  });
}

export function useSalvarPreferenciaDeResumo() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (resumoDiario) => salvarPreferencia(authApi, resumoDiario),
    onSuccess: (salva) => queryClient.setQueryData(alertasKeys.preferencia(), salva),
  });
}
