/**
 * @file Hooks TanStack Query dos lembretes da agenda (S2-B06 e S2-B07): a configuração do dono e
 * o estado dos lembretes e da anamnese das reservas.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';
import { ROLES } from '@/lib/roles';

import { listarEstadoDosLembretes, obterLembretes, salvarLembretes } from '../api/lembretes.api';
import { ATENDIMENTO_FEATURES, PAPEIS_GESTAO_BOT } from '../constants';
import { emBlocos } from '../lib/lembretes';
import { atendimentoKeys } from '../query-keys';

const UM_MINUTO_MS = 60_000;
const PAPEIS_DA_EQUIPE = Object.freeze([ROLES.DONO, ROLES.OPERADOR]);

/** Só o DONO, com a flag `atendimento.inbox` (o mesmo portão do back). */
export function useLembretes() {
  const { authApi, user } = useAuth();

  return useQuery({
    queryKey: atendimentoKeys.lembretes(),
    queryFn: ({ signal }) => obterLembretes(authApi, { signal }),
    enabled: podeVer({ roles: PAPEIS_GESTAO_BOT, feature: ATENDIMENTO_FEATURES.INBOX }, user),
  });
}

/** `mutate(corpo)`. Grava no cache o que o back confirmou. */
export function useSalvarLembretes() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (corpo) => salvarLembretes(authApi, corpo),
    onSuccess: (dados) => {
      queryClient.setQueryData(atendimentoKeys.lembretes(), dados);
      queryClient.invalidateQueries({ queryKey: atendimentoKeys.estadoDosLembretesTodos() });
    },
  });
}

/**
 * O estado dos lembretes e da anamnese das reservas, por id. Sem acesso (OPERADOR sem a flag, ou
 * módulo desligado) não consulta e devolve vazio: a ficha segue sem o selo.
 *
 * @param {string[]} reservaIds
 */
export function useEstadoDosLembretes(reservaIds) {
  const { authApi, user } = useAuth();
  const ids = [...new Set(reservaIds)].sort();

  return useQuery({
    queryKey: atendimentoKeys.estadoDosLembretes(ids),
    queryFn: async ({ signal }) => {
      const lotes = await Promise.all(
        emBlocos(ids).map((bloco) => listarEstadoDosLembretes(authApi, bloco, { signal })),
      );

      return Object.fromEntries(lotes.flat().map((estado) => [estado.reservaId, estado]));
    },
    enabled:
      ids.length > 0 &&
      podeVer({ roles: PAPEIS_DA_EQUIPE, feature: ATENDIMENTO_FEATURES.INBOX }, user),
    staleTime: UM_MINUTO_MS,
    retry: false,
  });
}
