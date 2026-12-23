/**
 * @file Renderiza seletor colunas, na área de CRM, expondo os estados e eventos necessários à
 * interface.
 */
import { Columns3, SlidersHorizontal } from 'lucide-react';
import { Link } from 'react-router-dom';

import { buttonVariants } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

import { caminhoDaSecao } from '../lib/secoes-configuracoes';

/**
 * @param {{
 *   colunas: import('../lib/colunas').Coluna[],
 *   selecionadas: string[],
 *   onAlternar: (id: string) => void,
 *   comLayout?: boolean,
 * }} props `comLayout` (`crm.layout`): atalho para personalizar a ficha
 */
export function SeletorColunas({ colunas, selecionadas, onAlternar, comLayout = false }) {
  const ultimaSelecionada = selecionadas.length === 1;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          buttonVariants({ variant: 'ghost', size: 'xs' }),
          'gap-1.5 text-muted-foreground hover:text-foreground',
        )}
      >
        <Columns3 aria-hidden="true" />
        Colunas
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="max-h-80 w-60 ring-border">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Colunas visíveis</DropdownMenuLabel>
          {colunas.map((coluna) => {
            const marcada = selecionadas.includes(coluna.id);

            return (
              <DropdownMenuCheckboxItem
                checked={marcada}
                closeOnClick={false}
                // Desmarcar a última deixaria a tabela vazia.
                disabled={marcada && ultimaSelecionada}
                key={coluna.id}
                onCheckedChange={() => onAlternar(coluna.id)}
              >
                {coluna.label}
              </DropdownMenuCheckboxItem>
            );
          })}
        </DropdownMenuGroup>
        {comLayout && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem render={<Link to={caminhoDaSecao('layout')} />}>
              <SlidersHorizontal aria-hidden="true" />
              Personalizar a ficha…
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
