/**
 * @file Hooks da pesquisa de satisfação (S2-F04): a configuração e o resumo do período (só DONO, com
 * a flag do inbox) e a pesquisa de uma conversa resolvida, para o painel. Papel e flag aqui são só
 * UX; o back decide com 403/404.
 */
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';

import {
  obterConfiguracaoDaPesquisa,
  obterPesquisaDaConversa,
  obterResumoDaPesquisa,
  salvarConfiguracaoDaPesquisa,
} from '../api/pesquisa-de-satisfacao.api';
import { ATENDIMENTO_FEATURES, PAPEIS_GESTAO_BOT } from '../constants';
import { atendimentoKeys } from '../query-keys';

/** 403 (flag) e 404 não melhoram com nova tentativa. */
const repetir = (tentativas, erro) => ![403, 404].includes(erro?.status) && tentativas < 2;

function useDonoComInbox() {
  const { authApi, user } = useAuth();
  const liberado = podeVer({ roles: PAPEIS_GESTAO_BOT, feature: ATENDIMENTO_FEATURES.INBOX }, user);

  return { authApi, liberado };
}

export function usePesquisaConfig() {
  const { authApi, liberado } = useDonoComInbox();

  return useQuery({
    queryKey: atendimentoKeys.pesquisaConfig(),
    queryFn: ({ signal }) => obterConfiguracaoDaPesquisa(authApi, { signal }),
    enabled: liberado,
    retry: repetir,
  });
}

/** `mutate({ ativo, texto, versaoAtual })`: grava e põe no cache o que o back confirmou. */
export function useSalvarPesquisa() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (corpo) => salvarConfiguracaoDaPesquisa(authApi, corpo),
    onSuccess: (dados) => queryClient.setQueryData(atendimentoKeys.pesquisaConfig(), dados),
  });
}

/** @param {number} dias */
export function useResumoDaPesquisa(dias) {
  const { authApi, liberado } = useDonoComInbox();

  return useQuery({
    queryKey: atendimentoKeys.pesquisaResumo(dias),
    queryFn: ({ signal }) => obterResumoDaPesquisa(authApi, dias, { signal }),
    enabled: liberado,
    placeholderData: keepPreviousData,
    retry: repetir,
  });
}

/**
 * A pesquisa da conversa (só existe na resolvida: a aberta nem busca).
 *
 * @param {string} conversaId
 * @param {{ enabled?: boolean }} [opcoes]
 */
export function usePesquisaDaConversa(conversaId, { enabled = true } = {}) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: atendimentoKeys.pesquisaDaConversa(conversaId),
    queryFn: ({ signal }) => obterPesquisaDaConversa(authApi, conversaId, { signal }),
    enabled: Boolean(conversaId) && enabled,
    retry: repetir,
  });
}
