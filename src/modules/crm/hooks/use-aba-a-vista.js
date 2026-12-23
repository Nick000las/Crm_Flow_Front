/**
 * @file Abas numa linha só, com rolagem lateral: a aba aberta por link ou por outra parte da tela
 * pode estar fora da área visível, então a lista rola até ela.
 */
import { useEffect, useRef } from 'react';

/** Uma linha, sem quebrar e sem mostrar a barra de rolagem. */
export const ABAS_EM_UMA_LINHA =
  'flex max-w-full justify-start overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden';

/**
 * @param {string} ativa a aba aberta
 * @returns {import('react').RefObject<HTMLElement | null>} vai no `ref` do `TabsList`
 */
export function useAbaAVista(ativa) {
  const ref = useRef(null);

  useEffect(() => {
    const lista = ref.current;
    const aba = lista?.querySelector('[role="tab"][aria-selected="true"]');

    if (!aba) {
      return;
    }

    const caixa = lista.getBoundingClientRect();
    const { left, right } = aba.getBoundingClientRect();

    // Só a lista rola: `scrollIntoView` moveria também a página.
    if (left < caixa.left) {
      lista.scrollLeft -= caixa.left - left;
    } else if (right > caixa.right) {
      lista.scrollLeft += right - caixa.right;
    }
  }, [ativa]);

  return ref;
}
