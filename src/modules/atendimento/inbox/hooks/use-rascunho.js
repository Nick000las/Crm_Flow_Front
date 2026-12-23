/**
 * @file Hooks do rascunho do bot (S1-D01-front): o pendente da conversa e as ações aprovar,
 * editar e assumir. O aviso `rascunho` do socket invalida `inboxKeys.rascunho`.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';

import { decidirRascunho, obterRascunho } from '../api/rascunho.api';
import { inboxKeys } from '../query-keys';
import { ACOES_DO_RASCUNHO } from '../rascunho-constants';
import { travarJanelaFechada } from './use-inbox';

/** O rascunho pendente da conversa (`null` quando não há). */
export function useRascunho(conversaId) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: inboxKeys.rascunho(conversaId),
    queryFn: ({ signal }) => obterRascunho(authApi, conversaId, { signal }),
    select: (dados) => dados?.rascunho ?? null,
    enabled: Boolean(conversaId),
  });
}

/**
 * Aprovar, editar ou assumir (`{ acao, rascunhoId, texto? }`). Com sucesso ou erro, relê o que a
 * decisão muda: rascunho, mensagens, responsável, histórico, lista e contagens.
 */
export function useDecidirRascunho(conversaId) {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  const reler = () =>
    Promise.all(
      [
        inboxKeys.rascunho(conversaId),
        inboxKeys.mensagens(conversaId),
        inboxKeys.cabecalho(conversaId),
        inboxKeys.historico(conversaId),
        inboxKeys.listas(),
        inboxKeys.contagens(),
      ].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
    );

  return useMutation({
    mutationFn: ({ acao, rascunhoId, texto }) =>
      decidirRascunho(authApi, conversaId, {
        acao,
        rascunhoId,
        texto: acao === ACOES_DO_RASCUNHO.EDITAR ? texto : undefined,
      }),
    onSuccess: () => {
      // O painel sai na hora, mesmo que a releitura falhe.
      queryClient.setQueryData(inboxKeys.rascunho(conversaId), { rascunho: null });

      return reler();
    },
    onError: (erro) => {
      travarJanelaFechada(queryClient, conversaId, erro);

      return reler();
    },
  });
}
