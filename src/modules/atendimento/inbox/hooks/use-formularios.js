/**
 * @file Hooks TanStack Query da anamnese pela conversa (S2-E02, CRM-08): a lista de envios da
 * conversa, os formulários ativos do CRM e o envio. Depois de enviar, relê a conversa e as
 * mensagens, para o texto saído aparecer no fio.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';

import {
  enviarFormularioPelaConversa,
  listarFormulariosAtivos,
  listarFormulariosDaConversa,
} from '../api/formularios.api';
import { inboxKeys } from '../query-keys';
import { usePodeUsarInbox } from './use-inbox';

/**
 * Envios da conversa. Erro (ex.: MASTER, sem permissão) vira `data` indefinido e a faixa some.
 *
 * @param {string} conversaId
 */
export function useFormulariosDaConversa(conversaId) {
  const { authApi } = useAuth();
  const habilitado = usePodeUsarInbox();

  return useQuery({
    queryKey: inboxKeys.formularios(conversaId),
    queryFn: ({ signal }) => listarFormulariosDaConversa(authApi, conversaId, { signal }),
    enabled: habilitado && Boolean(conversaId),
    retry: false,
  });
}

/**
 * Formulários ativos do CRM. Só carrega quando o diálogo está aberto.
 *
 * @param {boolean} habilitado
 */
export function useFormulariosAtivos(habilitado) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: inboxKeys.formulariosAtivos(),
    queryFn: async ({ signal }) => {
      const itens = await listarFormulariosAtivos(authApi, { signal });

      return Array.isArray(itens) ? itens : [];
    },
    enabled: habilitado,
    retry: false,
  });
}

/**
 * Manda o formulário pela conversa. Em sucesso relê a lista de envios, as mensagens e as
 * listas (a conversa sobe para o topo).
 *
 * @param {string} conversaId
 */
export function useEnviarFormulario(conversaId) {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (formularioId) => enviarFormularioPelaConversa(authApi, conversaId, formularioId),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: inboxKeys.formularios(conversaId) }),
        queryClient.invalidateQueries({ queryKey: inboxKeys.mensagens(conversaId) }),
        queryClient.invalidateQueries({ queryKey: inboxKeys.listas() }),
      ]),
  });
}
