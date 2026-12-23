/**
 * @file Entrada da tela nova: esmaece e sobe, sem remontar os filhos nem esperar a anterior sair.
 */
import { useCallback, useLayoutEffect, useRef } from 'react';

import { movimentoReduzido } from './animacao-tokens';
import { MOTION_DURATION, MOTION_EASE } from './motion-tokens';
import { RevelarTelaContext } from './revelar-tela';

const CURVA = `cubic-bezier(${MOTION_EASE.join(', ')})`;
const ENTRADA = [
  { opacity: 0, transform: 'translateY(8px)' },
  { opacity: 1, transform: 'none' },
];
const REVELACAO = [{ opacity: 0 }, { opacity: 1 }];

/** `element.animate` sem `fill`: ao terminar não sobra `transform`, que prenderia filhos `fixed`. */
export function ContentTransition({ transitionKey, children, className }) {
  const elemento = useRef(null);
  const emCurso = useRef(null);

  // Antes da pintura: a tela nova não aparece inteira por um quadro antes de esmaecer.
  useLayoutEffect(() => {
    if (movimentoReduzido()) {
      return undefined;
    }

    const animacao = elemento.current?.animate?.(ENTRADA, {
      duration: MOTION_DURATION.slow * 1000,
      easing: CURVA,
    });

    emCurso.current = animacao;

    return () => animacao?.cancel();
  }, [transitionKey]);

  // Conteúdo que chegou durante a entrada segue nela. Se ele ainda carrega dados, o esqueleto dele é
  // igual ao da tela: esmaecer ali só piscaria.
  const revelar = useCallback(() => {
    const caixa = elemento.current;

    if (
      movimentoReduzido() ||
      emCurso.current?.playState === 'running' ||
      caixa?.querySelector('[aria-busy="true"]')
    ) {
      return;
    }

    emCurso.current = caixa?.animate?.(REVELACAO, {
      duration: MOTION_DURATION.fast * 1000,
      easing: CURVA,
    });
  }, []);

  return (
    <RevelarTelaContext value={revelar}>
      <div ref={elemento} className={className}>
        {children}
      </div>
    </RevelarTelaContext>
  );
}
