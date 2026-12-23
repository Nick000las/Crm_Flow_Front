/**
 * @file Hooks TanStack Query do custo mensal (S2-H03): leitura dos últimos meses e gravação do
 * valor por mensagem da Meta (só DONO).
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';

import { obterCustos, salvarValoresDaMeta } from '../api/custos.api';
import { PAPEIS_CANAIS } from '../constants';
import { atendimentoKeys } from '../query-keys';

const MESES = 12;

/** Papéis de gestão (DONO e MASTER), sem exigir a flag de IA: a contagem da Meta não depende dela. */
export function useCustos() {
  const { authApi, user } = useAuth();

  return useQuery({
    queryKey: atendimentoKeys.custos(MESES),
    queryFn: ({ signal }) => obterCustos(authApi, MESES, { signal }),
    enabled: podeVer({ roles: PAPEIS_CANAIS }, user),
  });
}

/** `mutate(valores)`; depois de salvar, a lista é buscada de novo (o custo muda). */
export function useSalvarValoresDaMeta() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (valores) => salvarValoresDaMeta(authApi, valores),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: atendimentoKeys.custosTodos() }),
  });
}
