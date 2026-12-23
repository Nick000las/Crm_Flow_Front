/**
 * @file Hook de bloqueio temporário de envio após HTTP 429 (`RATE_LIMITED`) com contagem
 * baseada em timestamp real (`Date.now()`) nos fluxos de login.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

import { ehLimiteDeTentativas, prazoDoBloqueio, segundosRestantes } from '@/lib/limite-tentativas';

const INTERVALO_MS = 1000;

/**
 * Bloqueio do envio depois de um 429 `RATE_LIMITED` (login: e-mail e senha).
 *
 * Guarda o **prazo** (instante em ms), não um contador: `restantes` é
 * recalculado por `Date.now()` a cada segundo e ao voltar para a aba, então a
 * contagem fica certa mesmo com o navegador segurando o intervalo em segundo
 * plano. É estado separado do `submitError`: a tela pode limpar o alerta ao
 * digitar sem desbloquear o botão.
 *
 * @param {{ onLiberado?: () => void }} [options] `onLiberado` roda uma vez
 *   quando a contagem zera sozinha (não roda no `liberar()` manual).
 * @returns {{
 *   bloqueado: boolean,
 *   restantes: number,
 *   bloquearSePreciso: (error: unknown) => boolean,
 *   liberar: () => void,
 * }}
 */
export function useBloqueioDeTentativas({ onLiberado } = {}) {
  const [prazo, setPrazo] = useState(/** @type {number | null} */ (null));
  const [restantes, setRestantes] = useState(0);
  const onLiberadoRef = useRef(onLiberado);

  useEffect(() => {
    onLiberadoRef.current = onLiberado;
  }, [onLiberado]);

  useEffect(() => {
    if (prazo === null) {
      return undefined;
    }

    let ativo = true;

    function atualizar() {
      if (!ativo) {
        return;
      }

      const faltam = segundosRestantes(prazo, Date.now());

      setRestantes(faltam);

      if (faltam > 0) {
        return;
      }

      ativo = false;
      clearInterval(intervalo);
      setPrazo(null);
      onLiberadoRef.current?.();
    }

    const intervalo = setInterval(atualizar, INTERVALO_MS);

    document.addEventListener('visibilitychange', atualizar);

    return () => {
      ativo = false;
      clearInterval(intervalo);
      document.removeEventListener('visibilitychange', atualizar);
    };
  }, [prazo]);

  const bloquearSePreciso = useCallback((error) => {
    if (!ehLimiteDeTentativas(error)) {
      return false;
    }

    const agora = Date.now();
    const novoPrazo = prazoDoBloqueio(error, agora);

    setPrazo(novoPrazo);
    setRestantes(segundosRestantes(novoPrazo, agora));

    return true;
  }, []);

  const liberar = useCallback(() => {
    setPrazo(null);
    setRestantes(0);
  }, []);

  return { bloqueado: prazo !== null, restantes, bloquearSePreciso, liberar };
}
