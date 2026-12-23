/** @file Hooks do prazo de primeira resposta (S3-C04, S3-C05). Papel e flag aqui são só UX. */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';
import { ROLES } from '@/lib/roles';

import { definirSla, obterSla } from '../api/sla.api';
import { ATENDIMENTO_FEATURES } from '../constants';
import { atendimentoKeys } from '../query-keys';

const PAPEIS = Object.freeze([ROLES.MASTER, ROLES.DONO]);

export function useSla() {
  const { authApi, user } = useAuth();

  return useQuery({
    queryKey: atendimentoKeys.sla(),
    queryFn: ({ signal }) => obterSla(authApi, { signal }),
    enabled: podeVer({ roles: PAPEIS, feature: ATENDIMENTO_FEATURES.INBOX }, user),
    retry: (tentativas, erro) => ![403, 404].includes(erro?.status) && tentativas < 2,
  });
}

/** `mutate({ prazoMinutos, reencaminhar, maxReencaminhamentos })` (só DONO). */
export function useDefinirSla() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (corpo) => definirSla(authApi, corpo),
    onSuccess: (dados) => queryClient.setQueryData(atendimentoKeys.sla(), dados),
  });
}
