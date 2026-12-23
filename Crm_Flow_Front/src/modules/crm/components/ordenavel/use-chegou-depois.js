/**
 * @file Diz quais itens de uma lista chegaram depois que ela montou, para só eles esmaecerem.
 */
import { useState } from 'react';

/**
 * @param {Array<string | number>} chaves as chaves atuais da lista
 * @returns {(chave: string | number) => boolean}
 */
export function useChegouDepois(chaves) {
  const [iniciais] = useState(() => new Set(chaves));

  return (chave) => !iniciais.has(chave);
}
