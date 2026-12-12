/**
 * @file Tour de um item do guia (M3): ao chegar numa tela com `location.state.guia`, espera o
 * alvo do item aparecer e o destaca com o Driver.js; depois limpa o estado da navegação.
 */
import { useEffect, useRef } from 'react';
import { driver } from 'driver.js';
import { useLocation, useNavigate } from 'react-router-dom';

import { ITENS_DO_GUIA } from '@/lib/onboarding';
import { createDriverOptions, isTourElementVisible } from '@/lib/tours';

/** Rotas lazy (inbox, configurações do atendimento) levam um instante para pintar o alvo. */
const ESPERA_MAXIMA_MS = 4000;

function prefereMenosMovimento() {
  return (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export function useDestaqueDoGuia() {
  const location = useLocation();
  const navigate = useNavigate();
  const driverRef = useRef(null);
  const chave = location.state?.guia;
  const { pathname, search, hash } = location;

  useEffect(() => {
    const item = typeof chave === 'string' ? ITENS_DO_GUIA[chave] : null;

    if (!item) {
      return undefined;
    }

    const seletor = item.alvo ? `[data-tour="${item.alvo}"]` : null;
    const inicio = performance.now();
    let quadro = 0;

    function limparEstado() {
      navigate({ pathname, search, hash }, { replace: true, state: null });
    }

    function procurar() {
      const alvo = seletor ? document.querySelector(seletor) : null;

      if (alvo && isTourElementVisible(alvo)) {
        driverRef.current?.destroy();

        driverRef.current = driver({
          ...createDriverOptions(
            [
              {
                element: seletor,
                popover: { title: item.rotulo, description: item.descricao, side: 'bottom' },
              },
            ],
            { reducedMotion: prefereMenosMovimento() },
          ),
          doneBtnText: 'Entendi',
        });

        driverRef.current.drive();
        limparEstado();

        return;
      }

      if (!seletor || performance.now() - inicio > ESPERA_MAXIMA_MS) {
        limparEstado();

        return;
      }

      quadro = window.requestAnimationFrame(procurar);
    }

    quadro = window.requestAnimationFrame(procurar);

    return () => window.cancelAnimationFrame(quadro);
  }, [chave, pathname, search, hash, navigate]);

  // Trocar de tela fecha o destaque, como o tutorial da tela.
  useEffect(
    () => () => {
      driverRef.current?.destroy();
      driverRef.current = null;
    },
    [pathname],
  );
}
