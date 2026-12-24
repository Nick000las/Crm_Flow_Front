/**
 * @file Um item do catálogo. "Ativo" salva na hora; o menu "⋯" edita, desativa/reativa e exclui.
 */
import { Ban, CircleCheck, MoreHorizontal, Pencil, Trash2 } from 'lucide-react';

import { FieldError } from '@/components/field-error';
import { Surge } from '@/components/motion/surge';
import { TextoCortado } from '@/components/texto-cortado';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Switch } from '@/components/ui/switch';
import { TableCell, TableRow } from '@/components/ui/table';
import { toApiError } from '@/services/api';

import { useAtualizarItem } from '../../hooks/use-catalogo';
import { textoDoPreco } from '../../lib/catalogo';

/**
 * @param {{
 *   item: import('../../lib/catalogo').ItemDoCatalogo,
 *   podeEditar: boolean,
 *   onEditar: (item: import('../../lib/catalogo').ItemDoCatalogo) => void,
 *   onExcluir: (item: import('../../lib/catalogo').ItemDoCatalogo) => void,
 *   onSalvo: (aviso: string) => void,
 * }} props
 */
export function LinhaItem({ item, podeEditar, onEditar, onExcluir, onSalvo }) {
  const atualizar = useAtualizarItem();
  const ativo = atualizar.isPending ? atualizar.variables.parcial.ativo : item.ativo;

  function alternar(proximo) {
    atualizar.mutate(
      { id: item.id, parcial: { ativo: proximo } },
      {
        onSuccess: () =>
          onSalvo?.(proximo ? `"${item.nome}" reativado.` : `"${item.nome}" desativado.`),
      },
    );
  }

  return (
    <TableRow data-item-animado={item.id}>
      <TableCell className="whitespace-normal">
        <TextoCortado as="p" className="truncate text-sm font-medium">
          {item.nome}
        </TextoCortado>
        <Surge gap={0} visivel={Boolean(item.descricao)}>
          <TextoCortado as="p" className="mt-0.5 truncate text-xs text-muted-foreground">
            {item.descricao}
          </TextoCortado>
        </Surge>
        <Surge gap={0} visivel={Boolean(atualizar.error)}>
          <FieldError
            className="pt-1"
            message={atualizar.error ? toApiError(atualizar.error).message : null}
          />
        </Surge>
      </TableCell>

      <TableCell className="text-right text-sm tabular-nums whitespace-nowrap">
        <TextoCortado className="block truncate">{textoDoPreco(item.preco)}</TextoCortado>
      </TableCell>

      <TableCell className="text-center">
        {podeEditar ? (
          <Switch
            aria-label={`Ativo: ${item.nome}`}
            checked={ativo}
            disabled={atualizar.isPending}
            onCheckedChange={alternar}
          />
        ) : (
          <Badge variant={item.ativo ? 'secondary' : 'outline'}>
            {item.ativo ? 'Ativo' : 'Inativo'}
          </Badge>
        )}
      </TableCell>

      {podeEditar && (
        <TableCell className="text-right">
          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label={`Ações de ${item.nome}`}
              className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}
            >
              <MoreHorizontal aria-hidden="true" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44 ring-border">
              <DropdownMenuItem onClick={() => onEditar(item)}>
                <Pencil aria-hidden="true" />
                Editar
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => alternar(!item.ativo)}>
                {item.ativo ? <Ban aria-hidden="true" /> : <CircleCheck aria-hidden="true" />}
                {item.ativo ? 'Desativar' : 'Reativar'}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onExcluir(item)} variant="destructive">
                <Trash2 aria-hidden="true" />
                Excluir
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </TableCell>
      )}
    </TableRow>
  );
}
