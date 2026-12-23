/**
 * @file Gerencia o ciclo de vida do tutorial interativo (Driver.js) para a rota atual,
 * respeitando elementos visíveis, acessibilidade e preferência por movimento reduzido.
 */
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useLocation } from 'react-router-dom';

import { esmaecerCopia } from '@/components/motion/esmaecer-copia';
import { createDriverOptions, resolveTourForRoute, resolveVisibleTourSteps } from '@/lib/tours';

const TUTORIAL = '.driver-overlay, .driver-popover';

function prefersReducedMotion() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }

  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Expõe o controle de tutorial contextual da tela atual.
 * Encerra automaticamente o tour ao navegar ou desmontar o shell.
 */
export function useTour() {
  const { pathname, search } = useLocation();
  const instanceRef = useRef(null);
  const pedidoRef = useRef(null);

  const tour = useMemo(() => resolveTourForRoute(pathname, search), [pathname, search]);

  const stopTour = useCallback(() => {
    pedidoRef.current = null;

    if (instanceRef.current) {
      esmaecerCopia(TUTORIAL);
      instanceRef.current.destroy();
      instanceRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      stopTour();
    };
  }, [pathname, search, stopTour]);

  const startTour = useCallback(async () => {
    stopTour();

    // Só quem abre o tutorial baixa a biblioteca dele.
    const pedido = {};

    pedidoRef.current = pedido;

    const steps = resolveVisibleTourSteps(tour);

    if (steps.length === 0) {
      return;
    }

    const biblioteca = await import('driver.js').catch(() => null);

    // A pessoa saiu da tela (ou pediu de novo) enquanto a biblioteca chegava.
    if (!biblioteca || pedidoRef.current !== pedido) {
      return;
    }

    const driverInstance = biblioteca.driver({
      ...createDriverOptions(steps, { reducedMotion: prefersReducedMotion() }),
      // O Driver.js retira tudo na hora, e a tela clarearia de uma vez.
      onDestroyStarted: () => {
        esmaecerCopia(TUTORIAL);
        driverInstance.destroy();
      },
      onDestroyed: () => {
        if (instanceRef.current === driverInstance) {
          instanceRef.current = null;
        }
      },
    });

    instanceRef.current = driverInstance;
    driverInstance.drive();
  }, [stopTour, tour]);

  return {
    startTour,
    stopTour,
    hasTour: Boolean(tour?.steps?.length),
    tourId: tour?.id ?? null,
    tourTitle: tour?.title ?? 'Tutorial desta tela',
  };
}
