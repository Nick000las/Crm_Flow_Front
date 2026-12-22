/**
 * @file Hooks de equipes, presença e roteamento (S3-C01 a S3-C03): o painel do dono e as mudanças
 * (o back devolve o painel recalculado, que substitui o cache) e a presença de quem atende. Papel
 * e flag aqui são só UX.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';
import { ROLES } from '@/lib/roles';

import {
  apagarFila,
  atualizarFila,
  criarFila,
  definirLimiteDoAtendente,
  definirMinhaPresenca,
  definirRoteamento,
  listarFilas,
  obterMinhaPresenca,
  obterPainelDoRoteamento,
} from '../api/equipes.api';
import { ATENDIMENTO_FEATURES } from '../constants';
import { inboxKeys } from '../inbox/query-keys';
import { atendimentoKeys } from '../query-keys';

/** 403 (flag) e 404 não melhoram com nova tentativa. */
const repetir = (tentativas, erro) => ![403, 404].includes(erro?.status) && tentativas < 2;

const PAPEIS_DO_PAINEL = Object.freeze([ROLES.MASTER, ROLES.DONO]);
const PAPEIS_DA_EQUIPE = Object.freeze([ROLES.MASTER, ROLES.DONO, ROLES.OPERADOR]);

export function usePainelDoRoteamento() {
  const { authApi, user } = useAuth();
  const liberado = podeVer({ roles: PAPEIS_DO_PAINEL, feature: ATENDIMENTO_FEATURES.INBOX }, user);

  return useQuery({
    queryKey: atendimentoKeys.roteamento(),
    queryFn: ({ signal }) => obterPainelDoRoteamento(authApi, { signal }),
    enabled: liberado,
    retry: repetir,
  });
}

/** As filas da empresa (`[]` sem a flag do inbox ou enquanto não chegam). */
export function useFilas() {
  const { authApi, user } = useAuth();
  const liberado = podeVer({ roles: PAPEIS_DA_EQUIPE, feature: ATENDIMENTO_FEATURES.INBOX }, user);

  return useQuery({
    queryKey: atendimentoKeys.filas(),
    queryFn: ({ signal }) => listarFilas(authApi, { signal }),
    select: (dados) => dados?.itens ?? [],
    enabled: liberado,
    retry: repetir,
  });
}

/** Mutação do painel: grava, troca o cache pelo painel devolvido e relê a presença e os destinos. */
function useMudancaDoPainel(mutationFn) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    onSuccess: (painel) => {
      queryClient.setQueryData(atendimentoKeys.roteamento(), painel);
      void queryClient.invalidateQueries({ queryKey: atendimentoKeys.presenca() });
      void queryClient.invalidateQueries({ queryKey: inboxKeys.destinos() });
      void queryClient.invalidateQueries({ queryKey: atendimentoKeys.filas() });
    },
  });
}

/** `mutate({ ativo, limitePadrao })` (só DONO). */
export function useDefinirRoteamento() {
  const { authApi } = useAuth();

  return useMudancaDoPainel((corpo) => definirRoteamento(authApi, corpo));
}

/** `mutate({ nome, membros })` (só DONO). */
export function useCriarFila() {
  const { authApi } = useAuth();

  return useMudancaDoPainel((corpo) => criarFila(authApi, corpo));
}

/** `mutate({ filaId, nome?, membros? })` (só DONO). */
export function useAtualizarFila() {
  const { authApi } = useAuth();

  return useMudancaDoPainel(({ filaId, ...corpo }) => atualizarFila(authApi, filaId, corpo));
}

/** `mutate(filaId)` (só DONO). */
export function useApagarFila() {
  const { authApi } = useAuth();

  return useMudancaDoPainel((filaId) => apagarFila(authApi, filaId));
}

/** `mutate({ usuarioId, limite })` (só DONO); `limite: null` volta ao padrão. */
export function useDefinirLimiteDoAtendente() {
  const { authApi } = useAuth();

  return useMudancaDoPainel(({ usuarioId, limite }) =>
    definirLimiteDoAtendente(authApi, usuarioId, limite),
  );
}

export function useMinhaPresenca() {
  const { authApi, user } = useAuth();
  const liberado = podeVer({ roles: PAPEIS_DA_EQUIPE, feature: ATENDIMENTO_FEATURES.INBOX }, user);

  return useQuery({
    queryKey: atendimentoKeys.presenca(),
    queryFn: ({ signal }) => obterMinhaPresenca(authApi, { signal }),
    enabled: liberado,
    retry: repetir,
    // O horário de atendimento abre e fecha sozinho: relê de tempos em tempos.
    refetchInterval: 5 * 60 * 1000,
  });
}

/** `mutate(true | false)` (DONO e OPERADOR). */
export function useDefinirMinhaPresenca() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (disponivel) => definirMinhaPresenca(authApi, disponivel),
    onSuccess: (dados) => {
      queryClient.setQueryData(atendimentoKeys.presenca(), dados);
      void queryClient.invalidateQueries({ queryKey: atendimentoKeys.roteamento() });
    },
  });
}
