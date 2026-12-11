/**
 * @file Lê uma lista do painel MASTER (`GET` em `path`) com cancelamento e `recarregar()`,
 * no mesmo formato de `useTenant`. Base de `useAlteracoes` e `usePagamentosAdmin`.
 */
import { useCallback, useEffect, useState } from 'react';

import { isAbortError, toApiError } from '@/services/api';

/**
 * @param {{ get(path: string, options?: object): Promise<unknown> }} adminApi
 * @param {string} path
 */
export function useAdminLista(adminApi, path) {
  const [state, setState] = useState({
    itens: [],
    path,
    carregando: true,
    erro: null,
    revision: -1,
  });
  const [revalidacao, setRevalidacao] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    adminApi
      .get(path, { signal: controller.signal })
      .then((resposta) => {
        if (!controller.signal.aborted) {
          setState({
            itens: Array.isArray(resposta) ? resposta : [],
            path,
            carregando: false,
            erro: null,
            revision: revalidacao,
          });
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted && !isAbortError(error)) {
          setState((current) => ({
            itens: current.path === path ? current.itens : [],
            path,
            carregando: false,
            erro: toApiError(error),
            revision: revalidacao,
          }));
        }
      });

    return () => controller.abort();
  }, [adminApi, path, revalidacao]);

  const recarregar = useCallback(() => {
    setRevalidacao((atual) => atual + 1);
  }, []);

  if (state.path !== path) {
    return { itens: [], carregando: true, atualizando: false, erro: null, recarregar };
  }

  return { ...state, atualizando: !state.carregando && state.revision !== revalidacao, recarregar };
}
