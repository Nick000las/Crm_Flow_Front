/**
 * @file Item arrastável de uma `ListaQueAbre`: o `ItemRecolhivel` ligado a `useLinhaOrdenavel`.
 */
import { ItemRecolhivel } from '@/components/motion/recolhivel';

/**
 * Precisa de `key` estável. `linha` é a de `useLinhaOrdenavel`; a classe dela vai no cartão de dentro.
 *
 * @param {{ id: string, linha?: { ref: unknown, style: object }, as?: 'li' | 'div', className?: string }} props
 */
export function ItemDaOrdem({ id, linha, as = 'li', ...props }) {
  return (
    <ItemRecolhivel
      {...props}
      arrastavel
      as={as}
      data-item-animado={id}
      ref={linha?.ref}
      style={linha?.style}
    />
  );
}
