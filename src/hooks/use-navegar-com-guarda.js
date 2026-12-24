/**
 * @file `navigate` da casca: se a tela aberta tem alteração por salvar, pergunta antes de sair.
 */
import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

import { sairComGuarda } from '@/lib/guarda-de-saida';

/** @returns {(destino: string) => void} */
export function useNavegarComGuarda() {
  const navigate = useNavigate();

  return useCallback(
    (destino) => {
      const { pathname, search, origin } = window.location;
      const url = new URL(destino, origin);

      // Ir para o endereço em que já se está não desmonta a tela.
      if (url.pathname === pathname && url.search === search) {
        navigate(destino);
      } else {
        sairComGuarda(() => navigate(destino));
      }
    },
    [navigate],
  );
}
