/**
 * @file Entrada e saída do que surge e some dentro das telas: avisos, barras, contadores e itens de
 * lista. O que está saindo não recebe clique nem foco.
 */
import { AnimatePresence, motion, useIsPresent, useReducedMotion } from 'motion/react';

import {
  DESLOCAMENTO_PX,
  SEM_TRANSICAO,
  TRANSICAO_ENTRADA,
  TRANSICAO_SAIDA,
} from './animacao-tokens';
import { TRANSITION_FAST } from './motion-tokens';

const ELEMENTOS = Object.freeze({
  div: motion.div,
  li: motion.li,
  p: motion.p,
  span: motion.span,
});

const TRANSPARENTE = Object.freeze({ opacity: 0 });
const VISIVEL = Object.freeze({ opacity: 1 });
const ABAIXO = Object.freeze({ opacity: 0, transform: `translateY(${DESLOCAMENTO_PX}px)` });
// `transform` em texto roda na placa de vídeo; o `none` final não prende filhos `fixed`.
const NO_LUGAR = Object.freeze({
  opacity: 1,
  transform: 'translateY(0px)',
  transitionEnd: { transform: 'none' },
});

/**
 * Um item dentro de `PresencaDeItens`. Precisa de `key` estável (nunca o índice).
 *
 * @param {{ as?: 'div' | 'li' | 'p' | 'span', deslocar?: boolean }} props `deslocar={false}`: só
 *   opacidade, para contadores e itens arrastáveis
 */
export function ItemPresente({ as = 'div', deslocar = true, style, children, ...props }) {
  const presente = useIsPresent();
  const reduzir = useReducedMotion();
  const Elemento = ELEMENTOS[as];
  const entrada = deslocar ? TRANSICAO_ENTRADA : TRANSITION_FAST;

  return (
    <Elemento
      {...props}
      animate={deslocar ? NO_LUGAR : VISIVEL}
      exit={{ opacity: 0, transition: reduzir ? SEM_TRANSICAO : TRANSICAO_SAIDA }}
      inert={!presente}
      initial={reduzir ? false : deslocar ? ABAIXO : TRANSPARENTE}
      style={presente ? style : { ...style, pointerEvents: 'none' }}
      transition={reduzir ? SEM_TRANSICAO : entrada}
    >
      {children}
    </Elemento>
  );
}

/**
 * Lista em que itens entram e saem. A primeira carga não anima. Quem sai deixa o lugar na hora, então
 * o elemento pai precisa de `relative`.
 */
export function PresencaDeItens({ children }) {
  return (
    <AnimatePresence initial={false} mode="popLayout">
      {children}
    </AnimatePresence>
  );
}

/**
 * Um bloco que surge e some. Mantenha montado e mude só `visivel`: um `return null` antes dele corta a
 * saída. Durante a saída, o conteúdo fica como estava.
 *
 * @param {{ visivel: boolean, as?: 'div' | 'li' | 'p' | 'span', deslocar?: boolean }} props
 */
export function Presenca({ visivel, children, ...props }) {
  return (
    <AnimatePresence>
      {visivel && (
        <ItemPresente key="conteudo" {...props}>
          {children}
        </ItemPresente>
      )}
    </AnimatePresence>
  );
}
