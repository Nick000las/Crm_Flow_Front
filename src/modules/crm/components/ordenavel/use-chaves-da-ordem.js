/**
 * @file Uma chave estável por item sem id de uma lista que também troca de ordem. Sem mudar de ordem,
 * use `useChavesDaLista`.
 */
import { useState } from 'react';

import { moverPara } from '../../lib/ordem';

function ajustar({ chaves, proxima }, quantidade) {
  const novas = Array.from(
    { length: Math.max(0, quantidade - chaves.length) },
    (_, indice) => `item-${proxima + indice}`,
  );

  return { chaves: [...chaves.slice(0, quantidade), ...novas], proxima: proxima + novas.length };
}

/**
 * `remover` e `mover` vão junto da mesma mudança no valor.
 *
 * @param {number} quantidade
 */
export function useChavesDaOrdem(quantidade) {
  const [guardado, setGuardado] = useState(() => ajustar({ chaves: [], proxima: 0 }, quantidade));
  const estado = guardado.chaves.length === quantidade ? guardado : ajustar(guardado, quantidade);

  if (estado !== guardado) {
    setGuardado(estado);
  }

  const trocar = (mudanca) => setGuardado((atual) => ({ ...atual, chaves: mudanca(atual.chaves) }));

  return {
    chaves: estado.chaves,
    remover: (indice) => trocar((chaves) => chaves.filter((_, posicao) => posicao !== indice)),
    mover: (de, para) => trocar((chaves) => moverPara(chaves, de, para)),
  };
}
