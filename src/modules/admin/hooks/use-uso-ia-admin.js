/**
 * @file Hook administrativo que busca `GET /admin/atendimento/uso-ia?mes=` mantendo a lista atual durante recargas.
 */
import { useCallback, useEffect, useState } from 'react';

import { isAbortError, toApiError } from '@/services/api';

import { normalizarUsoIaAdmin } from '../lib/uso-ia';

/**
 * `GET /admin/atendimento/uso-ia?mes=` — uso de IA por empresa (MASTER).
 * Mesmo molde do `useTenants`: a recarga (e a troca de mês) mantém a lista
 * atual na tela até a nova chegar.
 *
 * @param {{ get(path: string, options?: object): Promise<unknown> }} adminApi
 * @param {string | null} mes `AAAA-MM`; `null` = mês atual
 */
export function useUsoIaAdmin(adminApi, mes) {
  const [state, setState] = useState({
    itens: null,
    carregando: true,
    erro: null,
    revision: -1,
  });
  const [revalidacao, setRevalidacao] = useState(0);
  const revision = `${mes ?? ''}|${revalidacao}`;

  useEffect(() => {
    const controller = new AbortController();
    const caminho = mes
      ? `/admin/atendimento/uso-ia?mes=${encodeURIComponent(mes)}`
      : '/admin/atendimento/uso-ia';

    adminApi
      .get(caminho, { signal: controller.signal })
      .then((resposta) => {
        if (!controller.signal.aborted) {
          setState({
            itens: normalizarUsoIaAdmin(resposta),
            revision,
            carregando: false,
            erro: null,
          });
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted && !isAbortError(error)) {
          setState((current) => ({
            ...current,
            revision,
            carregando: false,
            erro: toApiError(error),
          }));
        }
      });

    return () => controller.abort();
  }, [adminApi, mes, revalidacao, revision]);

  const recarregar = useCallback(() => {
    setRevalidacao((atual) => atual + 1);
  }, []);

  return { ...state, atualizando: !state.carregando && state.revision !== revision, recarregar };
}
