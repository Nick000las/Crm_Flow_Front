/**
 * @file Renderiza skeleton com brilho deslizante suave adaptado aos temas claro e escuro.
 */
import { cn } from '@/lib/utils';

function Skeleton({ className, ...props }) {
  return (
    <div data-slot="skeleton" className={cn('flow-skeleton rounded-md', className)} {...props} />
  );
}

export { Skeleton };
