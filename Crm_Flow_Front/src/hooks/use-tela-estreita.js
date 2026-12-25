/**
 * @file `true` abaixo de 768 px (o `md` do Tailwind): a lista troca a tabela por cartões.
 */
import { useSyncExternalStore } from 'react';

const CONSULTA = '(max-width: 767px)';

const lista = () => globalThis.matchMedia?.(CONSULTA);

function assinar(aoMudar) {
  const consulta = lista();

  consulta?.addEventListener?.('change', aoMudar);

  return () => consulta?.removeEventListener?.('change', aoMudar);
}

export function useTelaEstreita() {
  return useSyncExternalStore(
    assinar,
    () => lista()?.matches ?? false,
    () => false,
  );
}
