/**
 * @file Filtro da lista por fila na URL (`?fila=<id>`, S3-C06), sem perder os outros parâmetros.
 */
import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';

import { PARAMETRO_DA_FILA } from '../constants';
import { filaDaUrl } from '../lib/filtros';

/** @returns {[string | null, (filaId: string) => void]} a fila marcada e como trocá-la. */
export function useFiltroPorFila() {
  const [params, setParams] = useSearchParams();
  const fila = filaDaUrl(params.get(PARAMETRO_DA_FILA));

  const mudar = useCallback(
    (filaId) => {
      const proximo = new URLSearchParams(params);

      if (filaId) {
        proximo.set(PARAMETRO_DA_FILA, filaId);
      } else {
        proximo.delete(PARAMETRO_DA_FILA);
      }

      setParams(proximo);
    },
    [params, setParams],
  );

  return [fila, mudar];
}
