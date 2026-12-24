/**
 * @file Hooks TanStack Query para listar, criar e atualizar canais WhatsApp no módulo Atendimento e
 * para a qualidade do número (S3-D04).
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';

import {
  atualizarCanal,
  criarCanal,
  definirFilaDoCanal,
  listarCanais,
  listarQualidadeDosCanais,
  retomarEnviosAutomaticos,
  verificarQualidadeDoCanal,
} from '../api/canais.api';
import { ATENDIMENTO_FEATURES, PAPEIS_CANAIS } from '../constants';
import { atendimentoKeys } from '../query-keys';

/**
 * Canais do tenant. Busca com a flag e o papel de gestão (o mesmo portão da
 * rota). O módulo fica de fora de propósito: sem ele, o back dá 403
 * `MODULE_NOT_ENABLED` e a página mostra `AcessoIndisponivel`, em vez de
 * esperar para sempre uma busca que nunca sai.
 */
export function useCanais() {
  const { authApi, user } = useAuth();

  return useQuery({
    queryKey: atendimentoKeys.canais(),
    queryFn: ({ signal }) => listarCanais(authApi, { signal }),
    enabled: podeVer({ roles: PAPEIS_CANAIS, feature: ATENDIMENTO_FEATURES.CANAL_WHATSAPP }, user),
  });
}

/**
 * O corpo do POST/PUT pode levar o token, e o cache de mutações guarda as
 * `variables` por `gcTime` depois que o dialog fecha. Com 0, a mutação sai do
 * cache assim que ninguém a observa: o token não fica no estado da aplicação.
 */
const SEM_GUARDAR_O_CORPO = 0;

/** A configuração do bot também lista os números: sem relê-la, o bot não liga no número novo. */
const relerNumeros = (queryClient) =>
  Promise.all([
    queryClient.invalidateQueries({ queryKey: atendimentoKeys.canais() }),
    queryClient.invalidateQueries({ queryKey: atendimentoKeys.botConfiguracao() }),
  ]);

export function useCriarCanal() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (corpo) => criarCanal(authApi, corpo),
    gcTime: SEM_GUARDAR_O_CORPO,
    onSuccess: () => relerNumeros(queryClient),
  });
}

/** `mutate({ id, parcial })`. */
export function useAtualizarCanal() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, parcial }) => atualizarCanal(authApi, id, parcial),
    gcTime: SEM_GUARDAR_O_CORPO,
    onSuccess: () => relerNumeros(queryClient),
  });
}

/** `mutate({ id, filaId })` (só DONO). */
export function useDefinirFilaDoCanal() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, filaId }) => definirFilaDoCanal(authApi, id, filaId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: atendimentoKeys.canais() }),
  });
}

/** S3-D04: a qualidade de cada canal (mesmo portão da lista de canais). */
export function useQualidadeDosCanais() {
  const { authApi, user } = useAuth();

  return useQuery({
    queryKey: atendimentoKeys.qualidadeDosCanais(),
    queryFn: ({ signal }) => listarQualidadeDosCanais(authApi, { signal }),
    enabled: podeVer({ roles: PAPEIS_CANAIS, feature: ATENDIMENTO_FEATURES.CANAL_WHATSAPP }, user),
  });
}

/** `mutate(id)`: relê na Meta. */
export function useVerificarQualidade() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id) => verificarQualidadeDoCanal(authApi, id),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: atendimentoKeys.qualidadeDosCanais() }),
  });
}

/** `mutate(id)` (só DONO): retoma os envios automáticos. */
export function useRetomarEnviosAutomaticos() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id) => retomarEnviosAutomaticos(authApi, id),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: atendimentoKeys.qualidadeDosCanais() }),
  });
}
