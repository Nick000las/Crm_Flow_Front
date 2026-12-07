/**
 * @file Hooks TanStack Query do tom e do nome do assistente no Atendimento (S1-G04): leitura e gravação.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';

import { definirPersona, obterPersona } from '../api/persona.api';
import { ATENDIMENTO_FEATURES, PAPEIS_PERSONA } from '../constants';
import { atendimentoKeys } from '../query-keys';

/**
 * Nome e tom do assistente. Só DONO e MASTER, com a flag `atendimento.ia`; fora disso a busca
 * não sai (a seção mostra a mensagem de papel, sem ficar carregando).
 */
export function usePersona() {
  const { authApi, user } = useAuth();

  return useQuery({
    queryKey: atendimentoKeys.persona(),
    queryFn: ({ signal }) => obterPersona(authApi, { signal }),
    enabled: podeVer({ roles: PAPEIS_PERSONA, feature: ATENDIMENTO_FEATURES.IA }, user),
  });
}

/**
 * `mutate({ nomeAssistente, tom })`. Ao gravar, a resposta do back vira o dado da persona, sem
 * remontar o formulário (o rascunho e o foco ficam como estão).
 */
export function useDefinirPersona() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (dados) => definirPersona(authApi, dados),
    onSuccess: (persona) => queryClient.setQueryData(atendimentoKeys.persona(), persona),
  });
}
