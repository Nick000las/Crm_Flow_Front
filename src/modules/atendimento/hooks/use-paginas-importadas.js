/**
 * @file Hooks TanStack Query das páginas importadas por URL (S2-C02): lista com nova leitura
 * enquanto alguma está sendo processada, importar, reimportar e excluir.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';

import {
  excluirDocumento,
  importarPagina,
  listarDocumentos,
  reimportarPagina,
} from '../api/paginas-importadas.api';
import { ATENDIMENTO_FEATURES, PAPEIS_GESTAO_BOT } from '../constants';
import {
  algumaEmProcessamento,
  INTERVALO_DO_PROCESSAMENTO_MS,
  lerDocumentos,
  paginasImportadas,
} from '../lib/paginas-importadas';
import { atendimentoKeys } from '../query-keys';

/** Páginas importadas (só as de origem `url`) e os limites. Só DONO com `atendimento.ia`. */
export function usePaginasImportadas() {
  const { authApi, user } = useAuth();

  return useQuery({
    queryKey: atendimentoKeys.documentosDaBase(),
    queryFn: ({ signal }) => listarDocumentos(authApi, { signal }),
    enabled: podeVer({ roles: PAPEIS_GESTAO_BOT, feature: ATENDIMENTO_FEATURES.IA }, user),
    select: (dados) => {
      const { itens, limites } = lerDocumentos(dados);

      return { paginas: paginasImportadas(itens), limites };
    },
    refetchInterval: (consulta) => {
      const { itens } = lerDocumentos(consulta.state.data);

      return algumaEmProcessamento(paginasImportadas(itens))
        ? INTERVALO_DO_PROCESSAMENTO_MS
        : false;
    },
  });
}

/** Toda gravação refaz a lista: o estado da página vem do back. */
function useGravar(mutationFn) {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (variaveis) => mutationFn(authApi, variaveis),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: atendimentoKeys.documentosDaBase() }),
  });
}

/** `mutateAsync(url)`. */
export function useImportarPagina() {
  return useGravar((authApi, url) => importarPagina(authApi, url));
}

/** `mutateAsync(id)`. */
export function useReimportarPagina() {
  return useGravar((authApi, id) => reimportarPagina(authApi, id));
}

/** `mutateAsync(id)`. */
export function useExcluirPagina() {
  return useGravar((authApi, id) => excluirDocumento(authApi, id));
}
