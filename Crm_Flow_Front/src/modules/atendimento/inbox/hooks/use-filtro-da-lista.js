/**
 * @file Filtro da lista do inbox na URL (`?filtro=`, INB-03): lê o chip marcado e troca-o sem
 * perder os outros parâmetros (a conversa aberta fica).
 */
import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';

import { PARAMETRO_DO_FILTRO } from '../constants';
import { filtroDaUrl, proximoFiltro } from '../lib/filtros';

/**
 * @returns {[string | null, (clicado: string) => void]} o filtro marcado (ou `null`) e a troca
 *   (clicar no marcado desmarca).
 */
export function useFiltroDaLista() {
  const [params, setParams] = useSearchParams();
  const filtro = filtroDaUrl(params.get(PARAMETRO_DO_FILTRO));

  const mudar = useCallback(
    (clicado) => {
      const proximo = new URLSearchParams(params);
      const novo = proximoFiltro(filtro, clicado);

      if (novo) {
        proximo.set(PARAMETRO_DO_FILTRO, novo);
      } else {
        proximo.delete(PARAMETRO_DO_FILTRO);
      }

      setParams(proximo);
    },
    [filtro, params, setParams],
  );

  return [filtro, mudar];
}
