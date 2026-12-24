/**
 * @file Liga uma linha (`<tr>`) ao `ListaOrdenavel`. Devolve as props da linha e as do puxador,
 * já com o tempo e a curva dos tokens de animação.
 */
import { useCallback, useRef } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

import { OPCOES_WAAPI } from '@/components/motion/animacao-tokens';
import { cn } from '@/lib/utils';

/**
 * Liga uma linha (`<tr>`) ao `ListaOrdenavel`. Devolve as props da linha e
 * as do puxador, já com o tempo e a curva dos tokens de animação.
 *
 * @param {string} id
 * @param {boolean} desabilitado enquanto uma reordenação está salvando
 */
export function useLinhaOrdenavel(id, desabilitado) {
  const node = useRef(null);
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id,
    disabled: desabilitado,
    data: { dragBoundary: () => node.current?.parentElement },
    transition: OPCOES_WAAPI,
  });

  const attachNode = useCallback(
    (element) => {
      node.current = element;
      setNodeRef(element);
    },
    [setNodeRef],
  );

  return {
    linha: {
      ref: attachNode,
      className: cn(isDragging && 'relative z-10 bg-muted'),
      style: { transform: CSS.Translate.toString(transform), transition },
    },
    puxador: { ...attributes, ...listeners, ref: setActivatorNodeRef, disabled: desabilitado },
  };
}
