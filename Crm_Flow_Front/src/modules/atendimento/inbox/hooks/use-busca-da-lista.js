/**
 * @file Busca da lista do inbox na URL (`?busca=`, S2-G04): o campo responde na hora e a URL (que
 * dispara a consulta) só muda depois de `ESPERA_MS` sem tecla (debounce no evento). Troca sem
 * empilhar histórico e sem perder os outros parâmetros (filtro, etiquetas, conversa aberta).
 */
import { useCallback, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { useDebouncedCallback } from '@/hooks/use-debounced-callback';

import { BUSCA_DA_LISTA, PARAMETRO_DA_BUSCA } from '../constants';
import { buscaDaUrl, termoDaBusca } from '../lib/busca';

/**
 * @returns {{
 *   texto: string,
 *   termo: string | null,
 *   aguardando: boolean,
 *   mudar: (valor: string) => void,
 *   limpar: () => void,
 * }} `texto` é o que está no campo; `termo` é o que a consulta usa (da URL, já com o mínimo).
 */
export function useBuscaDaLista() {
  const [params, setParams] = useSearchParams();
  const daUrl = buscaDaUrl(params.get(PARAMETRO_DA_BUSCA));
  const [digitado, setDigitado] = useState(null);
  const texto = digitado ?? daUrl;

  const gravar = useCallback(
    (valor) => {
      setParams(
        (atuais) => {
          const proximo = new URLSearchParams(atuais);
          const limpo = buscaDaUrl(valor);

          if (limpo) {
            proximo.set(PARAMETRO_DA_BUSCA, limpo);
          } else {
            proximo.delete(PARAMETRO_DA_BUSCA);
          }

          return proximo;
        },
        { replace: true },
      );

      setDigitado(null);
    },
    [setParams],
  );

  const gravarComAtraso = useDebouncedCallback(gravar, BUSCA_DA_LISTA.ESPERA_MS);

  const mudar = useCallback(
    (valor) => {
      setDigitado(valor.slice(0, BUSCA_DA_LISTA.MAXIMO));
      gravarComAtraso(valor);
    },
    [gravarComAtraso],
  );

  const limpar = useCallback(() => gravar(''), [gravar]);

  return {
    texto,
    termo: termoDaBusca(daUrl),
    aguardando: digitado !== null && buscaDaUrl(digitado) !== daUrl,
    mudar,
    limpar,
  };
}
