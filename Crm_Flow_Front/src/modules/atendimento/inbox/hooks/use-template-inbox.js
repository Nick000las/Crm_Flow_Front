/**
 * @file Hooks TanStack Query do envio de template pelo inbox (S1-F04).
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';

import {
  enviarTemplateNaConversa,
  listarTemplatesDaConversa,
  obterPreviaDoTemplate,
} from '../api/template-inbox.api';
import { inboxKeys } from '../query-keys';

/** @param {string} conversaId */
const chave = (conversaId) => [...inboxKeys.conversa(conversaId), 'templates'];

export function useTemplatesDaConversa(conversaId) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: chave(conversaId),
    queryFn: ({ signal }) => listarTemplatesDaConversa(authApi, conversaId, { signal }),
    // O status muda pela Meta: reler a cada abertura.
    staleTime: 0,
  });
}

/** Sem repetição: a recusa (opt-out, não aprovado) é a resposta, não uma falha passageira. */
export function usePreviaDoTemplate(conversaId, templateId) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: [...chave(conversaId), templateId],
    queryFn: ({ signal }) => obterPreviaDoTemplate(authApi, conversaId, templateId, { signal }),
    enabled: Boolean(templateId),
    staleTime: 0,
    gcTime: 0,
    retry: false,
  });
}

export function useEnviarTemplateNaConversa(conversaId) {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ templateId, corpo }) =>
      enviarTemplateNaConversa(authApi, conversaId, templateId, corpo),
    // Também na falha: a mensagem pode ter sido gravada, e a prévia pode ter mudado.
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: inboxKeys.conversa(conversaId) }),
        queryClient.invalidateQueries({ queryKey: inboxKeys.listas() }),
      ]),
  });
}
