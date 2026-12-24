/**
 * @file Itens arrastáveis que abrem espaço ao entrar, o fecham ao sair e deslizam quando a ordem muda
 * pelos botões. O recorte existe só durante a animação: fixo, ele cortaria o item arrastado.
 */
import { useContext } from 'react';
import { motion, useIsPresent, useReducedMotion } from 'motion/react';

import { SEM_TRANSICAO, TRANSICAO_ENTRADA } from '@/components/motion/animacao-tokens';
import { ListaAnimada } from '@/components/motion/lista-animada';
import { OrdemContext } from '@/components/motion/ordem-context';
import { ListaRecolhivel } from '@/components/motion/recolhivel';

const FECHADO = Object.freeze({ height: 0, opacity: 0, overflow: 'clip' });
const ABERTO = Object.freeze({
  height: 'auto',
  opacity: 1,
  transitionEnd: { overflow: 'visible' },
});

/**
 * A lista (`ul`/`ol`) de `ItemDaOrdem`. O espaço entre os itens vai dentro deles, nunca em `gap`.
 *
 * @param {{ ordem: string[], as?: 'ul' | 'ol', deslizar?: boolean, className?: string }} props
 *   `deslizar`: sem ele, vale o do `ListaOrdenavel` em volta
 */
export function ItensDaOrdem({ ordem, deslizar, children, ...props }) {
  const doContexto = useContext(OrdemContext);

  return (
    <ListaAnimada {...props} deslizar={deslizar ?? doContexto} entrar={false} ordem={ordem}>
      <ListaRecolhivel ids={ordem}>{children}</ListaRecolhivel>
    </ListaAnimada>
  );
}

/**
 * Precisa de `key` estável. `linha` é a de `useLinhaOrdenavel`; a classe dela vai no cartão de dentro.
 *
 * @param {{ id: string, linha?: { ref: unknown, style: object }, as?: 'li' | 'div', className?: string }} props
 */
export function ItemDaOrdem({ id, linha, as = 'li', children, ...props }) {
  const Elemento = as === 'div' ? motion.div : motion.li;
  const presente = useIsPresent();
  const reduzir = useReducedMotion();
  const transition = reduzir ? SEM_TRANSICAO : TRANSICAO_ENTRADA;

  return (
    <Elemento
      {...props}
      animate={ABERTO}
      data-item-animado={id}
      exit={{ ...FECHADO, transition: { ...transition, overflow: SEM_TRANSICAO } }}
      inert={!presente}
      initial={reduzir ? false : FECHADO}
      ref={linha?.ref}
      style={linha?.style}
      transition={transition}
    >
      {children}
    </Elemento>
  );
}
