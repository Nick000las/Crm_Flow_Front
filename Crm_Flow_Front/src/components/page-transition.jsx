/**
 * @file Anima o conteúdo da rota sem remontar seus filhos nem descartar estado local.
 */
import { useLocation } from 'react-router-dom';

import { ContentTransition } from '@/components/motion/content-transition';
import { useDestino } from '@/hooks/use-destino';
import { chaveDaTela } from '@/lib/chave-da-tela';
import { trocaDeTela } from '@/lib/telas';
import { cn } from '@/lib/utils';

/**
 * Anima o conteúdo da rota sem remontar seus filhos nem descartar estado local. Quando o clique já
 * mostra o esqueleto da próxima tela, é ele que entra; o conteúdo chega dentro da mesma animação.
 */
export function PageTransition({ children, className }) {
  const atual = useLocation();
  const destino = useDestino();
  const { pathname } = trocaDeTela(atual, destino) ? destino : atual;

  return (
    <ContentTransition
      transitionKey={chaveDaTela(pathname)}
      className={cn('page-transition', className)}
    >
      {children}
    </ContentTransition>
  );
}
