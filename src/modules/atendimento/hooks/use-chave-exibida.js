/**
 * @file Chave do que está desenhado quando a consulta mantém os dados anteriores
 * (`keepPreviousData`): só muda quando os dados novos chegam, e é nessa hora que a troca anima.
 */
import { useState } from 'react';

/**
 * @param {string | number} chave filtros pedidos agora
 * @param {boolean} provisorio `isPlaceholderData` da consulta
 */
export function useChaveExibida(chave, provisorio) {
  const [exibida, setExibida] = useState(chave);

  if (!provisorio && exibida !== chave) {
    setExibida(chave);
  }

  return exibida;
}
