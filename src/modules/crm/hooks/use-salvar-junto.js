/**
 * @file Uma barra de salvar para várias partes da mesma tela. Cada parte registra se mudou, se está
 * pronta e como salvar e descartar; a barra é uma só (`BarraSalvarJunto`).
 */
import { createContext, useContext, useEffect, useId, useRef } from 'react';

import { useRegistrarRascunhoConfig } from './use-rascunho-config';

export const SalvarJuntoContext = createContext(null);

/**
 * @param {{
 *   mudou: boolean,
 *   pronto?: boolean,
 *   salvar: () => Promise<boolean>,
 *   descartar: () => void,
 * }} parte `salvar` mostra o próprio erro na parte e devolve se deu certo
 */
export function useParteDoSalvar({ mudou, pronto = true, salvar, descartar }) {
  const id = useId();
  const { registrar, remover } = useContext(SalvarJuntoContext);
  const acoes = useRef({ salvar, descartar });

  useRegistrarRascunhoConfig(mudou);

  useEffect(() => {
    acoes.current = { salvar, descartar };
  });

  useEffect(() => {
    registrar(id, { mudou, pronto, acoes });
  }, [id, mudou, pronto, registrar]);

  useEffect(() => () => remover(id), [id, remover]);
}
