/**
 * @file Lembretes de tarefa (Negócio M6.2): configuração (e-mail para respostas e regras) e o
 * histórico de envios de uma tarefa. Toda escrita relê a configuração inteira.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';

import {
  criarRegraLembrete,
  editarRegraLembrete,
  listarEnviosDaAtividade,
  obterConfigLembretes,
  removerRegraLembrete,
  salvarEmailResposta,
} from '../api/lembretes.api';
import { crmKeys } from '../query-keys';

export function useConfigLembretes({ enabled = true } = {}) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: crmKeys.lembretes(),
    queryFn: ({ signal }) => obterConfigLembretes(authApi, { signal }),
    enabled,
  });
}

function useMutacaoDeLembretes(mutationFn) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: crmKeys.lembretes() }),
  });
}

export function useSalvarEmailResposta() {
  const { authApi } = useAuth();

  return useMutacaoDeLembretes((emailResposta) => salvarEmailResposta(authApi, emailResposta));
}

export function useCriarRegraLembrete() {
  const { authApi } = useAuth();

  return useMutacaoDeLembretes((corpo) => criarRegraLembrete(authApi, corpo));
}

export function useEditarRegraLembrete() {
  const { authApi } = useAuth();

  return useMutacaoDeLembretes(({ id, parcial }) => editarRegraLembrete(authApi, id, parcial));
}

export function useRemoverRegraLembrete() {
  const { authApi } = useAuth();

  return useMutacaoDeLembretes((id) => removerRegraLembrete(authApi, id));
}

/**
 * Só busca com o item aberto.
 *
 * @param {string} leadId
 * @param {string} atividadeId
 * @param {{ enabled?: boolean }} [opcoes]
 */
export function useEnviosDaAtividade(leadId, atividadeId, { enabled = true } = {}) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: crmKeys.enviosDaAtividade(leadId, atividadeId),
    queryFn: ({ signal }) => listarEnviosDaAtividade(authApi, leadId, atividadeId, { signal }),
    enabled,
    // O `enviado` do WhatsApp pode virar `falhou` em até 1 hora: lê de novo a cada abertura.
    staleTime: 0,
    refetchOnMount: 'always',
  });
}
