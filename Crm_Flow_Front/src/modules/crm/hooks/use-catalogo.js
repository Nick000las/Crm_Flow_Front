/**
 * @file Catálogo de produtos e serviços: leitura e mutações com o cache aplicado na resposta.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';

import { atualizarItem, criarItem, excluirItem, listarCatalogo } from '../api/catalogo.api';
import { adicionarItem, removerItem, substituirItem } from '../lib/catalogo';
import { crmKeys } from '../query-keys';

const CHAVE = crmKeys.catalogo();

export function useCatalogo() {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: CHAVE,
    queryFn: ({ signal }) => listarCatalogo(authApi, { signal }),
  });
}

/** Aplica a resposta no cache e relê a lista (o back é a fonte da verdade). */
function useMutacaoDoCatalogo(mutationFn, aplicar) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    onSuccess: (resposta, variaveis) => {
      queryClient.setQueryData(CHAVE, (atual) =>
        atual ? aplicar(atual, resposta, variaveis) : atual,
      );

      return queryClient.invalidateQueries({ queryKey: CHAVE });
    },
  });
}

export function useCriarItem() {
  const { authApi } = useAuth();

  return useMutacaoDoCatalogo(
    (corpo) => criarItem(authApi, corpo),
    (atual, novo) => adicionarItem(atual, novo),
  );
}

/** Editar no dialog e ligar/desligar "Ativo" na linha. */
export function useAtualizarItem() {
  const { authApi } = useAuth();

  return useMutacaoDoCatalogo(
    ({ id, parcial }) => atualizarItem(authApi, id, parcial),
    (atual, item) => substituirItem(atual, item),
  );
}

export function useExcluirItem() {
  const { authApi } = useAuth();

  return useMutacaoDoCatalogo(
    ({ id }) => excluirItem(authApi, id),
    (atual, _resposta, { id }) => removerItem(atual, id),
  );
}
