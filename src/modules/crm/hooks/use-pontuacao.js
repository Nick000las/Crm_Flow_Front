/**
 * @file Hooks da Pontuação da conversa (S2-E06): a nota de uma pessoa (com a explicação) e as notas
 * de vários ids de uma vez. A leitura devolve `null` quando a pessoa ainda não tem conversa
 * pontuada, quando o recurso está desligado ou quando ela foi anonimizada.
 */
import { useQuery } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';

import { obterPontuacaoDaPessoa, obterPontuacoesEmLote } from '../api/pontuacao.api';
import { crmKeys } from '../query-keys';

/**
 * @param {string | null | undefined} leadId  sem pessoa, nem busca
 * @param {{ enabled?: boolean }} [opcoes]
 */
export function usePontuacaoDaPessoa(leadId, { enabled = true } = {}) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: crmKeys.pontuacaoDaPessoa(leadId),
    queryFn: ({ signal }) => obterPontuacaoDaPessoa(authApi, leadId, { signal }),
    enabled: Boolean(leadId) && enabled,
  });
}

/**
 * @param {string[]} leadIds  vazio não busca
 * @param {{ enabled?: boolean }} [opcoes]
 */
export function usePontuacoesEmLote(leadIds, { enabled = true } = {}) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: crmKeys.pontuacoesEmLote(leadIds),
    queryFn: ({ signal }) => obterPontuacoesEmLote(authApi, leadIds, { signal }),
    enabled: leadIds.length > 0 && enabled,
  });
}
