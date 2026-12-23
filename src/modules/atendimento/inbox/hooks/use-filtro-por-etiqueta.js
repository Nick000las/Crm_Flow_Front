/**
 * @file Filtro da lista por etiqueta na URL (`?etiquetas=id,id&etiquetasModo=e`, INB-20): lê as
 * etiquetas marcadas e o modo (todas juntas ou qualquer uma) e troca-os sem perder os outros
 * parâmetros (o chip do filtro e a conversa aberta ficam).
 */
import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';

import {
  MODOS_DO_FILTRO_DE_ETIQUETAS,
  PARAMETRO_DAS_ETIQUETAS,
  PARAMETRO_DO_MODO_DAS_ETIQUETAS,
} from '../constants';
import { alternarEtiqueta, etiquetasDaUrl, modoDaUrl } from '../lib/etiquetas';

/**
 * @returns {{
 *   filtro: { ids: string[], modo: string },
 *   alternar: (etiquetaId: string) => void,
 *   mudarModo: (modo: string) => void,
 *   limpar: () => void,
 * }}
 */
export function useFiltroPorEtiqueta() {
  const [params, setParams] = useSearchParams();
  const bruto = params.get(PARAMETRO_DAS_ETIQUETAS);
  const modoBruto = params.get(PARAMETRO_DO_MODO_DAS_ETIQUETAS);
  const filtro = useMemo(
    () => ({ ids: etiquetasDaUrl(bruto), modo: modoDaUrl(modoBruto) }),
    [bruto, modoBruto],
  );

  const gravar = useCallback(
    (ids, modo) => {
      const proximo = new URLSearchParams(params);

      if (ids.length > 0) {
        proximo.set(PARAMETRO_DAS_ETIQUETAS, ids.join(','));
      } else {
        proximo.delete(PARAMETRO_DAS_ETIQUETAS);
      }

      if (ids.length > 1 && modo === MODOS_DO_FILTRO_DE_ETIQUETAS.E) {
        proximo.set(PARAMETRO_DO_MODO_DAS_ETIQUETAS, modo);
      } else {
        proximo.delete(PARAMETRO_DO_MODO_DAS_ETIQUETAS);
      }

      setParams(proximo);
    },
    [params, setParams],
  );

  const alternar = useCallback(
    (etiquetaId) => gravar(alternarEtiqueta(filtro.ids, etiquetaId), filtro.modo),
    [filtro, gravar],
  );
  const mudarModo = useCallback((modo) => gravar(filtro.ids, modo), [filtro.ids, gravar]);
  const limpar = useCallback(() => gravar([], filtro.modo), [filtro.modo, gravar]);

  return { filtro, alternar, mudarModo, limpar };
}
