/**
 * @file Hooks TanStack Query da chave "entender documentos": leitura e gravação.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';

import { obterEntenderDocumentos, salvarEntenderDocumentos } from '../api/entender-documentos.api';
import { ATENDIMENTO_FEATURES, PAPEIS_GESTAO_BOT } from '../constants';
import { atendimentoKeys } from '../query-keys';

/** Só DONO com a flag `atendimento.ia` (o mesmo portão do back). */
export function useEntenderDocumentos() {
  const { authApi, user } = useAuth();

  return useQuery({
    queryKey: atendimentoKeys.entenderDocumentos(),
    queryFn: ({ signal }) => obterEntenderDocumentos(authApi, { signal }),
    enabled: podeVer({ roles: PAPEIS_GESTAO_BOT, feature: ATENDIMENTO_FEATURES.IA }, user),
  });
}

/** `mutate(ligado)`. Grava no cache o que o back confirmou. */
export function useSalvarEntenderDocumentos() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (ligado) => salvarEntenderDocumentos(authApi, ligado),
    onSuccess: (dados) => queryClient.setQueryData(atendimentoKeys.entenderDocumentos(), dados),
  });
}
