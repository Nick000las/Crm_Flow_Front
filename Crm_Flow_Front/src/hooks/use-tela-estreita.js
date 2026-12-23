/**
 * @file Tela estreita (celular): tabelas largas viram cartões. Troca o que é renderizado, em vez de
 * esconder por CSS, para não duplicar ids nem textos no DOM.
 */
import { useSyncExternalStore } from 'react';

const CONSULTA = '(max-width: 639px)';

const consultar = () => (typeof window === 'undefined' ? undefined : window.matchMedia?.(CONSULTA));

function assinar(aoMudar) {
  const media = consultar();

  media?.addEventListener('change', aoMudar);

  return () => media?.removeEventListener('change', aoMudar);
}

/** @returns {boolean} largura abaixo do breakpoint `sm` */
export function useTelaEstreita() {
  return useSyncExternalStore(
    assinar,
    () => Boolean(consultar()?.matches),
    () => false,
  );
}
