/**
 * @file Hooks TanStack Query das etiquetas de conversa (S2-A07, INB-20): o catálogo, o
 * vínculo com a conversa (com a etiqueta aparecendo na hora e voltando se o back recusar) e a
 * gestão do catálogo pelo DONO.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';

import {
  criarEtiqueta,
  editarEtiqueta,
  etiquetarConversa,
  listarEtiquetas,
  tirarEtiquetaDaConversa,
} from '../api/etiquetas.api';
import { inboxKeys } from '../query-keys';
import { usePodeUsarInbox } from './use-inbox';

/**
 * O catálogo da empresa. O back responde `{ itens, limite }`; qualquer outra forma (rota ainda
 * não publicada) vira catálogo vazio, e o inbox segue sem o filtro.
 *
 * @param {{ incluirDesativadas?: boolean }} [opcoes]
 */
export function useEtiquetas({ incluirDesativadas = false } = {}) {
  const { authApi } = useAuth();
  const habilitado = usePodeUsarInbox();

  return useQuery({
    queryKey: inboxKeys.etiquetas(incluirDesativadas),
    queryFn: async ({ signal }) => {
      const resposta = await listarEtiquetas(authApi, { incluirDesativadas }, { signal });

      return Array.isArray(resposta?.itens) ? resposta : { itens: [], limite: 0 };
    },
    enabled: habilitado,
  });
}

/** Relê o que depende das etiquetas: o catálogo, as listas e a conversa. */
function useRecarregarEtiquetas() {
  const queryClient = useQueryClient();

  return (conversaId) =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: inboxKeys.etiquetasTodas() }),
      queryClient.invalidateQueries({ queryKey: inboxKeys.listas() }),
      conversaId
        ? queryClient.invalidateQueries({ queryKey: inboxKeys.cabecalho(conversaId) })
        : null,
    ]);
}

/**
 * Põe e tira etiquetas da conversa aberta. A etiqueta muda no cabeçalho antes da resposta; se o
 * back recusar (desativada, limite, sem acesso), volta ao que era e o erro sobe para a tela.
 *
 * @param {string} conversaId
 */
export function useEtiquetasDaConversa(conversaId) {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();
  const recarregar = useRecarregarEtiquetas();
  const chave = inboxKeys.cabecalho(conversaId);

  /** @param {(atuais: object[]) => object[]} mudar */
  async function aplicarNoCabecalho(mudar) {
    await queryClient.cancelQueries({ queryKey: chave });

    const anterior = queryClient.getQueryData(chave);

    if (anterior) {
      queryClient.setQueryData(chave, { ...anterior, etiquetas: mudar(anterior.etiquetas ?? []) });
    }

    return { anterior };
  }

  const desfazer = (_erro, _etiqueta, contexto) => {
    if (contexto?.anterior) {
      queryClient.setQueryData(chave, contexto.anterior);
    }
  };

  const por = useMutation({
    mutationFn: (etiqueta) => etiquetarConversa(authApi, conversaId, etiqueta.id),
    onMutate: (etiqueta) =>
      aplicarNoCabecalho((atuais) =>
        atuais.some((item) => item.id === etiqueta.id) ? atuais : [...atuais, etiqueta],
      ),
    onError: desfazer,
    onSettled: () => recarregar(conversaId),
  });

  const tirar = useMutation({
    mutationFn: (etiqueta) => tirarEtiquetaDaConversa(authApi, conversaId, etiqueta.id),
    onMutate: (etiqueta) =>
      aplicarNoCabecalho((atuais) => atuais.filter((item) => item.id !== etiqueta.id)),
    onError: desfazer,
    onSettled: () => recarregar(conversaId),
  });

  return { por, tirar };
}

/** Criar etiqueta (só o DONO). `mutate({ nome, cor })`. */
export function useCriarEtiqueta() {
  const { authApi } = useAuth();
  const recarregar = useRecarregarEtiquetas();

  return useMutation({
    mutationFn: (corpo) => criarEtiqueta(authApi, corpo),
    onSuccess: () => recarregar(null),
  });
}

/** Renomear, trocar a cor, desativar ou reativar (só o DONO). `mutate({ id, parcial })`. */
export function useEditarEtiqueta() {
  const { authApi } = useAuth();
  const recarregar = useRecarregarEtiquetas();

  return useMutation({
    mutationFn: ({ id, parcial }) => editarEtiqueta(authApi, id, parcial),
    onSuccess: () => recarregar(null),
  });
}
