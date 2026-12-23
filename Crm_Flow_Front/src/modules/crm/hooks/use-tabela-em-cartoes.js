/**
 * @file Abaixo de `lg`, a tabela de leads vira cartões: com o menu lateral, um tablet não tem
 * largura para as colunas. Troca o que é renderizado, para não duplicar ids nem textos no DOM.
 */
import { useSyncExternalStore } from 'react';

const CONSULTA = '(max-width: 1023px)';

const consultar = () => (typeof window === 'undefined' ? undefined : window.matchMedia?.(CONSULTA));

function assinar(aoMudar) {
  const media = consultar();

  media?.addEventListener('change', aoMudar);

  return () => media?.removeEventListener('change', aoMudar);
}

/** @returns {boolean} largura abaixo do breakpoint `lg` */
export function useTabelaEmCartoes() {
  return useSyncExternalStore(
    assinar,
    () => Boolean(consultar()?.matches),
    () => false,
  );
}
