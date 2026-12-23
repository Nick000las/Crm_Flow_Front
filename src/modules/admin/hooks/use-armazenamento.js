/**
 * @file Hook de leitura de `GET /admin/armazenamento` na área master, preservando o resumo
 * atual na tela durante revalidações.
 */
import { useCallback, useEffect, useState } from 'react';

import { isAbortError, toApiError } from '@/services/api';

import { normalizarResumo } from '../lib/armazenamento';

/**
 * `GET /admin/armazenamento` — uso dos arquivos, só leitura (MASTER).
 * Mesmo molde do `useTenants`: a recarga mantém o resumo atual na tela.
 *
 * @param {{ get(path: string, options?: object): Promise<unknown> }} adminApi
 */
export function useArmazenamento(adminApi) {
  const [state, setState] = useState({
    resumo: null,
    carregando: true,
    erro: null,
    revision: -1,
  });
  const [revalidacao, setRevalidacao] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    adminApi
      .get('/admin/armazenamento', { signal: controller.signal })
      .then((resposta) => {
        if (!controller.signal.aborted) {
          setState({
            resumo: normalizarResumo(resposta),
            revision: revalidacao,
            carregando: false,
            erro: null,
          });
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted && !isAbortError(error)) {
          setState((current) => ({
            ...current,
            revision: revalidacao,
            carregando: false,
            erro: toApiError(error),
          }));
        }
      });

    return () => controller.abort();
  }, [adminApi, revalidacao]);

  const recarregar = useCallback(() => {
    setRevalidacao((atual) => atual + 1);
  }, []);

  return { ...state, atualizando: !state.carregando && state.revision !== revalidacao, recarregar };
}
