/**
 * @file "⋯" de uma linha ou cartão com o "Excluir" dentro: excluir tem a mesma cara em todo o
 * CRM e não fica a um toque. Travado, o menu abre e diz o motivo.
 */
import { MoreHorizontal } from 'lucide-react';

import { buttonVariants } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

/**
 * @param {{
 *   nome: string,
 *   onExcluir: () => void,
 *   motivo?: string | null,
 *   disabled?: boolean,
 * }} props `nome` entra no rótulo acessível do "⋯"
 */
export function MenuExcluir({ nome, onExcluir, motivo = null, disabled = false }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Mais ações de ${nome}`}
        className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}
        disabled={disabled}
        title="Mais ações"
      >
        <MoreHorizontal aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuItem disabled={Boolean(motivo)} onClick={onExcluir} variant="destructive">
          Excluir
        </DropdownMenuItem>
        {motivo && <p className="px-1.5 py-1 text-xs text-muted-foreground">{motivo}</p>}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
