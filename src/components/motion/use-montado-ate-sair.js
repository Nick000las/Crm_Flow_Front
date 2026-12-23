/**
 * @file Mantém um modal do Base UI montado até a saída terminar, quando ele só é montado aberto.
 */
import { useEffect, useState } from 'react';

import { MODAL_EXIT } from './motion-tokens';

// Folga para o último quadro da saída.
const ESPERA_MS = MODAL_EXIT.duration * 1000 + 50;

/**
 * Troque `{aberto && <XDialog open={aberto} />}` por `{montado && <XDialog open={aberto} />}`. Para
 * `ConfirmationDialog` e outros `NativeDialog`, use `ModalPresence`.
 *
 * @param {boolean} aberto
 * @returns {boolean} `montado`
 */
export function useMontadoAteSair(aberto) {
  const [montado, setMontado] = useState(aberto);

  if (aberto && !montado) {
    setMontado(true);
  }

  useEffect(() => {
    if (aberto) {
      return undefined;
    }

    const espera = window.setTimeout(() => setMontado(false), ESPERA_MS);

    return () => window.clearTimeout(espera);
  }, [aberto]);

  return aberto || montado;
}
