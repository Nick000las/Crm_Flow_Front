/**
 * @file Hooks TanStack Query dos templates do WhatsApp: lista, campos do CRM, gravação, exclusão e
 * envio à Meta.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';

import { ATENDIMENTO_FEATURES, PAPEIS_CANAIS } from '../../constants';
import { atendimentoKeys } from '../../query-keys';
import {
  atualizarTemplate,
  criarTemplate,
  enviarTemplateParaAprovacao,
  excluirTemplate,
  listarCamposDoTemplate,
  listarTemplates,
} from '../api/templates.api';
import { ESTADOS_DO_TEMPLATE, INTERVALO_DE_PENDENTES_MS } from '../constants';

function usePodeGerirTemplates() {
  const { user } = useAuth();

  return podeVer({ roles: PAPEIS_CANAIS, feature: ATENDIMENTO_FEATURES.CANAL_WHATSAPP }, user);
}

/** Com algum pendente, relê de tempos em tempos: a resposta da Meta chega pelo back. */
export function useTemplates() {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: atendimentoKeys.templates(),
    queryFn: ({ signal }) => listarTemplates(authApi, { signal }),
    enabled: usePodeGerirTemplates(),
    refetchInterval: (query) =>
      query.state.data?.some((t) => t.estado === ESTADOS_DO_TEMPLATE.EM_APROVACAO)
        ? INTERVALO_DE_PENDENTES_MS
        : false,
  });
}

export function useCamposDoTemplate() {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: atendimentoKeys.camposDoTemplate(),
    queryFn: ({ signal }) => listarCamposDoTemplate(authApi, { signal }),
    enabled: usePodeGerirTemplates(),
  });
}

/** Relê a lista depois de qualquer mutação, com erro também (o envio recusado muda o estado). */
function useMutacaoDeTemplates(mutationFn) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: atendimentoKeys.templates(), exact: true }),
  });
}

/** `mutate({ id, corpo })`: sem `id`, cria. */
export function useSalvarTemplate() {
  const { authApi } = useAuth();

  return useMutacaoDeTemplates(({ id, corpo }) =>
    id ? atualizarTemplate(authApi, id, corpo) : criarTemplate(authApi, corpo),
  );
}

export function useEnviarTemplate() {
  const { authApi } = useAuth();

  return useMutacaoDeTemplates((id) => enviarTemplateParaAprovacao(authApi, id));
}

export function useExcluirTemplate() {
  const { authApi } = useAuth();

  return useMutacaoDeTemplates((id) => excluirTemplate(authApi, id));
}
