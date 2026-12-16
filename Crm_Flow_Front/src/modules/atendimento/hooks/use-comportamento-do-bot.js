/**
 * @file Hooks TanStack Query do comportamento do bot (S2-G09): leitura e gravação da chave da
 * configuração por tenant. Papel e flag aqui são só UX; o back decide com 403.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';

import { obterComportamentoDoBot, salvarComportamentoDoBot } from '../api/comportamento-do-bot.api';
import { ATENDIMENTO_FEATURES, PAPEIS_GESTAO_BOT } from '../constants';
import { atendimentoKeys } from '../query-keys';

/** Só DONO com a flag `atendimento.ia` (o mesmo portão das outras chaves do bot). */
export function useComportamentoDoBot() {
  const { authApi, user } = useAuth();

  return useQuery({
    queryKey: atendimentoKeys.comportamentoDoBot(),
    queryFn: ({ signal }) => obterComportamentoDoBot(authApi, { signal }),
    enabled: podeVer({ roles: PAPEIS_GESTAO_BOT, feature: ATENDIMENTO_FEATURES.IA }, user),
  });
}

/** `mutate({ valor, versaoAtual })`. Grava no cache o que o back confirmou. */
export function useSalvarComportamentoDoBot() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (corpo) => salvarComportamentoDoBot(authApi, corpo),
    onSuccess: (dados) => queryClient.setQueryData(atendimentoKeys.comportamentoDoBot(), dados),
  });
}
