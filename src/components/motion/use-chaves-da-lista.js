/**
 * @file Uma chave estável por linha de formulário sem id, para a linha certa entrar e sair: com o
 * índice como chave, remover uma do meio fecharia a última.
 */
import { useState } from 'react';

function ajustar({ chaves, proxima }, quantidade) {
  const novas = Array.from(
    { length: Math.max(0, quantidade - chaves.length) },
    (_, indice) => `linha-${proxima + indice}`,
  );

  return { chaves: [...chaves.slice(0, quantidade), ...novas], proxima: proxima + novas.length };
}

/**
 * Linhas a mais ou a menos no fim se ajustam sozinhas; ao remover uma linha, chame `remover` junto da
 * mudança do valor; ao trocar a ordem, `mover`.
 *
 * @param {number} quantidade
 * @returns {{
 *   chaves: string[],
 *   remover: (indice: number) => void,
 *   mover: (de: number, para: number) => void,
 * }}
 */
export function useChavesDaLista(quantidade) {
  const [guardado, setGuardado] = useState(() => ajustar({ chaves: [], proxima: 0 }, quantidade));
  const estado = guardado.chaves.length === quantidade ? guardado : ajustar(guardado, quantidade);

  if (estado !== guardado) {
    setGuardado(estado);
  }

  const trocar = (mudanca) => setGuardado((atual) => ({ ...atual, chaves: mudanca(atual.chaves) }));

  return {
    chaves: estado.chaves,
    remover: (indice) => trocar((chaves) => chaves.filter((_, posicao) => posicao !== indice)),
    mover: (de, para) =>
      trocar((chaves) => {
        const sem = chaves.filter((_, posicao) => posicao !== de);

        return [...sem.slice(0, para), chaves[de], ...sem.slice(para)];
      }),
  };
}
