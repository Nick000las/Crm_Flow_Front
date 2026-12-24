/**
 * @file O relógio do Início: anda de minuto em minuto, para esperas e horários não ficarem parados.
 */
import { useEffect, useState } from 'react';

const UM_MINUTO_MS = 60_000;

/** @returns {number} agora, em milissegundos */
export function useAgora() {
  const [agora, setAgora] = useState(() => Date.now());

  useEffect(() => {
    const relogio = setInterval(() => setAgora(Date.now()), UM_MINUTO_MS);

    return () => clearInterval(relogio);
  }, []);

  return agora;
}
