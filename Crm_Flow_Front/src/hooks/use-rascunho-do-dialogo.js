/**
 * @file O formulário avisa ao `DialogoComRascunho` se há algo preenchido e se está salvando.
 */
import { createContext, useContext, useLayoutEffect, useState } from 'react';

export const SEM_RASCUNHO = Object.freeze({ mudou: false, salvando: false });

/** Recebe `{ mudou, salvando }`; fora de um `DialogoComRascunho`, não faz nada. */
export const RascunhoContext = createContext(() => {});

/**
 * Chame no formulário montado dentro do diálogo: o que ele tem ao abrir é o ponto de partida.
 *
 * @param {unknown} valores o que a pessoa preenche (serializável)
 * @param {boolean} [salvando] durante o envio o diálogo não fecha
 */
export function useRascunhoDoDialogo(valores, salvando = false) {
  const avisar = useContext(RascunhoContext);
  const atual = JSON.stringify(valores);
  const [inicial] = useState(atual);
  const mudou = atual !== inicial;

  // Layout effect: um Esc logo depois da tecla já encontra o estado certo.
  useLayoutEffect(() => {
    avisar({ mudou, salvando });
  }, [avisar, mudou, salvando]);

  useLayoutEffect(() => () => avisar(SEM_RASCUNHO), [avisar]);
}
