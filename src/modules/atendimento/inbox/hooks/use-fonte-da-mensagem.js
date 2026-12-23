/**
 * @file Hook da fonte de uma resposta do bot (S2-C04): carrega só quando o diálogo está aberto.
 */
import { useQuery } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';

import { obterFonteDaMensagem } from '../api/inbox.api';
import { inboxKeys } from '../query-keys';

/**
 * @param {string} conversaId
 * @param {string} mensagemId
 * @param {{ ativo: boolean }} opcoes  `ativo`: o diálogo está aberto
 */
export function useFonteDaMensagem(conversaId, mensagemId, { ativo }) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: inboxKeys.fonteDaMensagem(conversaId, mensagemId),
    queryFn: ({ signal }) => obterFonteDaMensagem(authApi, conversaId, mensagemId, { signal }),
    enabled: ativo,
    staleTime: 0,
  });
}
