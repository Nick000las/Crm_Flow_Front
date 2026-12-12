/**
 * @file Lê um recurso do painel MASTER (`GET` em `path`) com cancelamento e `recarregar()`, no
 * mesmo formato de `useTenant`. `useAdminLista` é o caso de lista (base de alterações e pagamentos).
 */
import { useCallback, useEffect, useState } from 'react';

import { isAbortError, toApiError } from '@/services/api';

/**
 * @param {{ get(path: string, options?: object): Promise<unknown> }} adminApi
 * @param {string} path
 * @returns {{ dados: any, carregando: boolean, atualizando: boolean, erro: unknown,
 *   recarregar: () => void }}
 */
export function useAdminRecurso(adminApi, path) {
  const [state, setState] = useState({
    dados: null,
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
            dados: resposta ?? null,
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
            dados: current.path === path ? current.dados : null,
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
    return { dados: null, carregando: true, atualizando: false, erro: null, recarregar };
  }

  return {
    dados: state.dados,
    carregando: state.carregando,
    erro: state.erro,
    atualizando: !state.carregando && state.revision !== revalidacao,
    recarregar,
  };
}

/**
 * @param {{ get(path: string, options?: object): Promise<unknown> }} adminApi
 * @param {string} path
 */
export function useAdminLista(adminApi, path) {
  const { dados, ...resto } = useAdminRecurso(adminApi, path);

  return { itens: Array.isArray(dados) ? dados : [], ...resto };
}
