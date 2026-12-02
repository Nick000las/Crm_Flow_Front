/**
 * @file Hooks TanStack Query para listar, criar e atualizar canais WhatsApp no módulo Atendimento.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';

import { atualizarCanal, criarCanal, listarCanais } from '../api/canais.api';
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

export function useCriarCanal() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (corpo) => criarCanal(authApi, corpo),
    gcTime: SEM_GUARDAR_O_CORPO,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: atendimentoKeys.canais() }),
  });
}

/** `mutate({ id, parcial })`. */
export function useAtualizarCanal() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, parcial }) => atualizarCanal(authApi, id, parcial),
    gcTime: SEM_GUARDAR_O_CORPO,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: atendimentoKeys.canais() }),
  });
}
