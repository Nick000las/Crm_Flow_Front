/**
 * @file Hooks TanStack Query das perguntas sem resposta (S2-C06): a lista por situação e as
 * decisões do dono (ignorar, já respondido, voltar para a lista).
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';

import { criarDocumentoDaLacuna, decidirLacuna, listarLacunas } from '../api/lacunas.api';
import { ATENDIMENTO_FEATURES, PAPEIS_GESTAO_BOT } from '../constants';
import { lerLacunas } from '../lib/lacunas';
import { atendimentoKeys } from '../query-keys';

/** A lista da situação pedida e o resumo. Só DONO com `atendimento.ia`. */
export function useLacunas(situacao) {
  const { authApi, user } = useAuth();

  return useQuery({
    queryKey: atendimentoKeys.lacunasDaBase(situacao),
    queryFn: ({ signal }) => listarLacunas(authApi, situacao, { signal }),
    enabled: podeVer({ roles: PAPEIS_GESTAO_BOT, feature: ATENDIMENTO_FEATURES.IA }, user),
    select: lerLacunas,
  });
}

/** `mutateAsync({ id, acao })`. Refaz todas as listas (o resumo e os filtros mudam juntos). */
export function useDecidirLacuna() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, acao }) => decidirLacuna(authApi, id, acao),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: atendimentoKeys.lacunasTodas() }),
  });
}

/** `mutateAsync({ id, corpo })`. Refaz as perguntas e a lista de documentos. */
export function useCriarDocumentoDaLacuna() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, corpo }) => criarDocumentoDaLacuna(authApi, id, corpo),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: atendimentoKeys.lacunasTodas() }),
        queryClient.invalidateQueries({ queryKey: atendimentoKeys.documentosDaBase() }),
      ]),
  });
}
