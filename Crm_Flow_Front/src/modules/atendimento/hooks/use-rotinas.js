/**
 * @file Hooks TanStack Query das rotinas do bot: lista, ferramentas, gravação, ativar com desfazer,
 * apagar, histórico e prévia (S2-A02).
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';

import {
  apagarRotina,
  criarRotina,
  definirRotinaAtiva,
  editarRotina,
  listarFerramentasDoBot,
  listarModelosDeRotina,
  listarRotinas,
  listarVersoesDaRotina,
  preverRotina,
} from '../api/rotinas.api';
import { ATENDIMENTO_FEATURES, PAPEIS_GESTAO_BOT } from '../constants';
import { atendimentoKeys } from '../query-keys';

/** Só DONO com a flag `atendimento.ia` (o mesmo portão do back). */
function usePodeGerirRotinas() {
  const { user } = useAuth();

  return podeVer({ roles: PAPEIS_GESTAO_BOT, feature: ATENDIMENTO_FEATURES.IA }, user);
}

/** Rotinas e limites. */
export function useRotinas() {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: atendimentoKeys.rotinas(),
    queryFn: ({ signal }) => listarRotinas(authApi, { signal }),
    enabled: usePodeGerirRotinas(),
  });
}

/** Modelos de rotina prontos (texto vindo do back; só leitura). */
export function useModelosDeRotina() {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: atendimentoKeys.modelosDeRotina(),
    queryFn: ({ signal }) => listarModelosDeRotina(authApi, { signal }),
    enabled: usePodeGerirRotinas(),
    staleTime: Infinity,
  });
}

/** Catálogo de ferramentas com a autonomia do tenant (pode vir vazio). */
export function useFerramentasDoBot() {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: atendimentoKeys.ferramentasDoBot(),
    queryFn: ({ signal }) => listarFerramentasDoBot(authApi, { signal }),
    enabled: usePodeGerirRotinas(),
  });
}

/** Histórico de uma rotina; só busca quando `habilitado` (detalhe aberto). */
export function useVersoesDaRotina(id, habilitado) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: atendimentoKeys.rotinaVersoes(id),
    queryFn: ({ signal }) => listarVersoesDaRotina(authApi, id, { signal }),
    enabled: Boolean(id) && habilitado,
  });
}

/** Toda gravação refaz a lista: o back devolve a ordem e a contagem de ativas certas. */
function useGravarRotina(mutationFn) {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (variaveis) => mutationFn(authApi, variaveis),
    onSettled: () => queryClient.invalidateQueries({ queryKey: atendimentoKeys.rotinasTodas() }),
  });
}

/** `mutate(corpo)`. */
export function useCriarRotina() {
  return useGravarRotina((authApi, corpo) => criarRotina(authApi, corpo));
}

/** `mutate({ id, corpo })`. */
export function useEditarRotina() {
  return useGravarRotina((authApi, { id, corpo }) => editarRotina(authApi, id, corpo));
}

/** `mutateAsync({ id, ativa })`. */
export function useDefinirRotinaAtiva() {
  return useGravarRotina((authApi, { id, ativa }) => definirRotinaAtiva(authApi, id, ativa));
}

/** `mutateAsync(id)`. */
export function useApagarRotina() {
  return useGravarRotina((authApi, id) => apagarRotina(authApi, id));
}

/** `mutate(corpo)`: não grava nada, por isso não refaz a lista. */
export function usePreviaDaRotina() {
  const { authApi } = useAuth();

  return useMutation({ mutationFn: (corpo) => preverRotina(authApi, corpo) });
}
