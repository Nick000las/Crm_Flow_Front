/**
 * @file Abre e fecha painéis pequenos animando a altura, no mesmo tempo nos dois sentidos: o que
 * está abaixo se desloca junto e, numa saída mais curta, pularia. Para lista longa use `flow-aparece`: a altura
 * recalcula o layout a cada quadro.
 */
import { useState } from 'react';
import { AnimatePresence, motion, useIsPresent, useReducedMotion } from 'motion/react';

import { SEM_TRANSICAO, TRANSICAO_ENTRADA } from './animacao-tokens';

const FECHADO = Object.freeze({ height: 0, opacity: 0 });
const ABERTO = Object.freeze({ height: 'auto', opacity: 1 });
// A margem do recorte deixa o anel de foco dos campos aparecer.
const RECORTE = Object.freeze({ overflow: 'clip', overflowClipMargin: '4px' });
// Item arrastável: o recorte só existe durante a animação, senão cortaria o item arrastado.
const FECHADO_SOLTO = Object.freeze({ ...FECHADO, overflow: 'clip' });
const ABERTO_SOLTO = Object.freeze({ ...ABERTO, transitionEnd: { overflow: 'visible' } });

function Painel({ as = 'div', arrastavel = false, children, style, ...props }) {
  const Elemento = as === 'li' ? motion.li : motion.div;
  const presente = useIsPresent();
  const reduzir = useReducedMotion();
  const fechado = arrastavel ? FECHADO_SOLTO : FECHADO;
  const transicao = reduzir ? SEM_TRANSICAO : TRANSICAO_ENTRADA;

  return (
    <Elemento
      {...props}
      animate={arrastavel ? ABERTO_SOLTO : ABERTO}
      exit={{ ...fechado, transition: { ...transicao, overflow: SEM_TRANSICAO } }}
      inert={!presente}
      initial={reduzir ? false : fechado}
      style={arrastavel ? style : { ...style, ...RECORTE }}
      transition={transicao}
    >
      {children}
    </Elemento>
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

/**
 * Itens de lista curta que abrem espaço ao entrar e o fecham ao sair. Fica montada mesmo sem itens,
 * para o primeiro também animar; o espaço entre eles vai dentro de cada um. Quando todos são trocados
 * de uma vez (descartar, copiar de outro), a lista muda sem animar: os dois conjuntos apareceriam
 * juntos.
 *
 * @param {{ ids: string[], children: import('react').ReactNode }} props
 */
export function ListaRecolhivel({ ids, children }) {
  const assinatura = ids.join();
  const [vista, setVista] = useState({ ids, assinatura, versao: 0 });

  if (vista.assinatura !== assinatura) {
    const trocouTudo =
      ids.length > 0 && vista.ids.length > 0 && !ids.some((id) => vista.ids.includes(id));

    setVista({ ids, assinatura, versao: vista.versao + (trocouTudo ? 1 : 0) });
  }

  return (
    <AnimatePresence initial={false} key={vista.versao}>
      {children}
    </AnimatePresence>
  );
}

/**
 * Um item de `ListaRecolhivel`; precisa de `key` estável. `arrastavel`: não recorta o conteúdo depois
 * de aberto.
 */
export function ItemRecolhivel(props) {
  return <Painel {...props} />;
}
