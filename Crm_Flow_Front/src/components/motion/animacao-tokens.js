/**
 * @file Tokens das animações de conteúdo no JavaScript. Espelham `styles/motion.css` e
 * `styles/animacoes.css`: ao mudar um lado, mude o outro.
 */
import { MOTION_DURATION, MOTION_EASE } from './motion-tokens';

export const DESLOCAMENTO_PX = 6;
export const DURACAO_SAIDA = 0.1;
export const DURACAO_DESTAQUE_MS = 900;

export const TRANSICAO_ENTRADA = Object.freeze({
  duration: MOTION_DURATION.standard,
  ease: MOTION_EASE,
});

export const TRANSICAO_SAIDA = Object.freeze({ duration: DURACAO_SAIDA, ease: MOTION_EASE });

export const SEM_TRANSICAO = Object.freeze({ duration: 0 });

/** Opções de `Element.animate`, que usa milissegundos e curva em texto. */
export const OPCOES_WAAPI = Object.freeze({
  duration: MOTION_DURATION.standard * 1000,
  easing: `cubic-bezier(${MOTION_EASE.join(', ')})`,
});

/** Para código fora de componentes; em componentes prefira `useReducedMotion`. */
export function movimentoReduzido() {
  return Boolean(
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  );
}
