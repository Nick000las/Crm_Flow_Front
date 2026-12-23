/**
 * @file Realça por um instante o item que acabou de chegar ou mudar de lugar (`flow-destaque`).
 */
import { useCallback, useEffect, useState } from 'react';

import { DURACAO_DESTAQUE_MS } from './animacao-tokens';

/**
 * Uso: `const [destacado, destacar] = useDestaque()`; no item, `flow-destaque` quando
 * `destacado === item.id`. Chame `destacar(id)` quando a mudança aparecer na tela.
 *
 * @returns {[string | null, (id: string) => void]}
 */
export function useDestaque() {
  const [alvo, setAlvo] = useState(null);

  useEffect(() => {
    if (!alvo) {
      return undefined;
    }

    const espera = window.setTimeout(() => setAlvo(null), DURACAO_DESTAQUE_MS);

    return () => window.clearTimeout(espera);
  }, [alvo]);

  // Objeto novo a cada chamada: o tempo recomeça mesmo com o mesmo item.
  const destacar = useCallback((id) => setAlvo({ id }), []);

  return [alvo?.id ?? null, destacar];
}
