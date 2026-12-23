/**
 * @file Fundo do item ativo de um menu de links, que desliza do item anterior para o novo. O item
 * precisa de `relative` e o conteúdo dele também, para ficar por cima.
 */
import { motion, useReducedMotion } from 'motion/react';

import { SEM_TRANSICAO, TRANSICAO_ENTRADA } from './animacao-tokens';

/** @param {{ grupo: string }} props `grupo` identifica o menu; um realce por menu */
export function RealceAtivo({ grupo }) {
  const reduzir = useReducedMotion();

  return (
    <motion.span
      aria-hidden="true"
      className="pointer-events-none absolute -inset-px rounded-xl border border-primary/30 bg-primary/[0.07] shadow-xs"
      data-slot="realce-ativo"
      layoutId={grupo}
      transition={reduzir ? SEM_TRANSICAO : TRANSICAO_ENTRADA}
    />
  );
}
