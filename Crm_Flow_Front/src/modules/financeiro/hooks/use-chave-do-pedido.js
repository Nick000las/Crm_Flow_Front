/**
 * @file Chave que impede o mesmo envio de gravar duas vezes: nasce com o formulário, repete em cada
 * tentativa e muda quando o conteúdo muda depois de um envio.
 */
import { useRef } from 'react';

import { novoPedido, pedidoDoEnvio } from '../lib/financeiro';

/** @returns {(corpo: object) => string} chame no envio, com o corpo sem a chave */
export function useChaveDoPedido() {
  const pedidoRef = useRef(null);

  if (pedidoRef.current === null) {
    pedidoRef.current = novoPedido();
  }

  return (corpo) => {
    pedidoRef.current = pedidoDoEnvio(pedidoRef.current, corpo);

    return pedidoRef.current.chave;
  };
}
