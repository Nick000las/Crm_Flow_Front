/**
 * @file Link para a tela com o formulário de um alvo do assistente; sem tela liberada, não mostra nada.
 */
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

import { useTelaDoLink } from '../hooks/use-tela-do-link';

/** @param {{ link: string }} props */
export function LinkDaTela({ link }) {
  const tela = useTelaDoLink(link);

  return (
    tela && (
      <Link
        className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'gap-1.5')}
        to={tela.rota}
      >
        Abrir {tela.nome}
        <ArrowRight aria-hidden="true" className="size-4" />
      </Link>
    )
  );
}
