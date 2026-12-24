/**
 * @file Diz se a troca de ordem deve deslizar: por botão sim; por arraste não, porque quem arrastou já
 * viu os itens se moverem.
 */
import { useState } from 'react';

/**
 * @param {string[]} ids os itens na ordem atual
 * @returns {{ deslizar: boolean, marcarArraste: () => void }} `marcarArraste`: chame ao soltar
 */
export function useOrdemQueDesliza(ids) {
  const assinatura = ids.join();
  const [vista, setVista] = useState({ assinatura, deslizar: true, arrastou: false });

  if (vista.assinatura !== assinatura) {
    setVista({ assinatura, deslizar: !vista.arrastou, arrastou: false });
  }

  return {
    deslizar: vista.deslizar,
    marcarArraste: () => setVista((atual) => ({ ...atual, arrastou: true })),
  };
}
