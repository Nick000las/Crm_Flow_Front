/**
 * @file Hooks TanStack Query das instruções do bot: leitura e gravação do texto do dono (CFG-04).
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';

import { obterInstrucoes, salvarInstrucoes } from '../api/instrucoes.api';
import { ATENDIMENTO_FEATURES, PAPEIS_GESTAO_BOT } from '../constants';
import { atendimentoKeys } from '../query-keys';

/** Texto e limite. Só DONO com a flag `atendimento.ia` (o mesmo portão do back). */
export function useInstrucoes() {
  const { authApi, user } = useAuth();

  return useQuery({
    queryKey: atendimentoKeys.instrucoes(),
    queryFn: ({ signal }) => obterInstrucoes(authApi, { signal }),
    enabled: podeVer({ roles: PAPEIS_GESTAO_BOT, feature: ATENDIMENTO_FEATURES.IA }, user),
  });
}

/**
 * `mutate(texto)`. Grava o que o back devolveu no cache, sem reler: o texto salvo é o que o
 * servidor confirmou.
 */
export function useSalvarInstrucoes() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (instrucoes) => salvarInstrucoes(authApi, instrucoes),
    onSuccess: (dados) => {
      queryClient.setQueryData(atendimentoKeys.instrucoes(), dados);
      // Os termos "Não prometa: ..." das promessas proibidas saem deste texto.
      queryClient.invalidateQueries({ queryKey: atendimentoKeys.promessasProibidas() });
    },
  });
}
