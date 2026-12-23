/**
 * @file Abre e fecha painéis pequenos animando a altura. Para lista longa use `flow-aparece`: a altura
 * recalcula o layout a cada quadro.
 */
import { AnimatePresence, motion, useIsPresent, useReducedMotion } from 'motion/react';

import { SEM_TRANSICAO, TRANSICAO_ENTRADA, TRANSICAO_SAIDA } from './animacao-tokens';

const FECHADO = Object.freeze({ height: 0, opacity: 0 });
const ABERTO = Object.freeze({ height: 'auto', opacity: 1 });
// A margem do recorte deixa o anel de foco dos campos aparecer.
const RECORTE = Object.freeze({ overflow: 'clip', overflowClipMargin: '4px' });

function Painel({ children, style, ...props }) {
  const presente = useIsPresent();
  const reduzir = useReducedMotion();

  return (
    <motion.div
      {...props}
      animate={ABERTO}
      exit={{ ...FECHADO, transition: reduzir ? SEM_TRANSICAO : TRANSICAO_SAIDA }}
      inert={!presente}
      initial={reduzir ? false : FECHADO}
      style={{ ...style, ...RECORTE }}
      transition={reduzir ? SEM_TRANSICAO : TRANSICAO_ENTRADA}
    >
      {children}
    </motion.div>
  );
}

/**
 * Já aberto na montagem, não anima. O botão fica com quem chama (`aria-expanded` e `aria-controls`
 * com o mesmo `id`). Espaçamento vai dentro do painel, não em margem: ela não acompanha a altura.
 *
 * @param {{ aberto: boolean, id?: string, className?: string }} props
 */
export function Recolhivel({ aberto, children, ...props }) {
  return (
    <AnimatePresence initial={false}>
      {aberto && (
        <Painel key="painel" {...props}>
          {children}
        </Painel>
      )}
    </AnimatePresence>
  );
}
