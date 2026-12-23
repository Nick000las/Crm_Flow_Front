/**
 * @file Hook da linha do tempo da pessoa (S2-E04): páginas por cursor com "Carregar mais" e filtro
 * por tipo. A chave fica sob `atendimentoKeys.inbox()`, então o tempo real a refaz junto.
 */
import { useInfiniteQuery } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';

import { listarHistoricoDaPessoa } from '../api/historico-da-pessoa.api';
import { podeVerLinhaDoTempo } from '../lib/historico-da-pessoa';
import { atendimentoKeys } from '../query-keys';

/** Tamanho da página pedida ao back (o máximo do contrato). */
const LIMITE_DA_PAGINA = 50;

/**
 * @param {string} pessoaId
 * @param {{ tipo?: string }} [filtro]
 */
export function useHistoricoDaPessoa(pessoaId, filtro = {}) {
  const { authApi, user } = useAuth();
  const tipo = filtro.tipo ?? '';

  return useInfiniteQuery({
    queryKey: [...atendimentoKeys.inbox(), 'pessoas', pessoaId, 'historico', tipo],
    queryFn: ({ pageParam, signal }) =>
      listarHistoricoDaPessoa(
        authApi,
        pessoaId,
        { tipo, cursor: pageParam, limite: LIMITE_DA_PAGINA },
        { signal },
      ),
    initialPageParam: null,
    getNextPageParam: (ultima) => ultima.proximoCursor ?? undefined,
    enabled: Boolean(pessoaId) && podeVerLinhaDoTempo(user),
  });
}
