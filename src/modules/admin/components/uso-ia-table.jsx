/**
 * @file Tabela de consumo mensal de IA por empresa na área master (`/admin/uso-ia`),
 * preservando a ordem da resposta com ação direta de ajuste de teto.
 */
import { Ban, CircleCheck, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';

import { TabelaVazia } from '@/components/loading-skeletons';
import { ModulePlaceholder } from '@/components/module-placeholder';
import { TextoCortado } from '@/components/texto-cortado';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableColumnsHeader, TableRow } from '@/components/ui/table';
import { textoDeCentavos } from '@/lib/dinheiro';
import { textoDoPercentual } from '@/lib/uso-da-cota';

import { MODELO_USO_DE_IA } from '../lib/modelos-de-tabela';
import { situacaoDoTenant } from '../lib/uso-ia';
import { TEXTOS_USO_IA_ADMIN as T } from '../lib/uso-ia-textos';

/**
 * Uso de IA por empresa, na ordem da resposta (maior uso primeiro, do back).
 *
 * @param {{
 *   itens: import('../lib/uso-ia').UsoIaDoTenant[],
 *   onEditar: (item: import('../lib/uso-ia').UsoIaDoTenant) => void,
 * }} props
 */
export function UsoIaTable({ itens, onEditar }) {
  if (itens.length === 0) {
    return (
      <TabelaVazia modelo={MODELO_USO_DE_IA}>
        <ModulePlaceholder description={T.vazioDescricao} icon={Sparkles} title={T.vazioTitulo} />
      </TabelaVazia>
    );
  }

  return (
    <div className="theme-data-table overflow-x-auto rounded-xl border border-border">
      <Table aria-label={T.ariaTabela} className="block md:table" modelo={MODELO_USO_DE_IA}>
        <TableColumnsHeader className="hidden md:table-header-group" modelo={MODELO_USO_DE_IA} />

        <TableBody className="block md:table-row-group">
          {itens.map((item) => {
            const situacao = situacaoDoTenant(item);
            const Icone = situacao.liberada ? CircleCheck : Ban;

            return (
              <TableRow
                className="grid grid-cols-1 py-2 hover:bg-muted/40 md:table-row md:py-0"
                key={item.tenantId}
              >
                <TableCell className="block font-medium whitespace-normal wrap-anywhere md:table-cell">
                  <Link
                    className="block underline-offset-4 outline-none hover:underline focus-visible:underline"
                    to={`/admin/tenants/${item.tenantId}`}
                  >
                    <TextoCortado className="block md:truncate">{item.nome}</TextoCortado>
                  </Link>
                </TableCell>
                <TableCell className="flex justify-between gap-3 py-1 text-xs tabular-nums md:table-cell md:py-3 md:text-right">
                  <span className="text-muted-foreground md:hidden">{T.colunaGasto}</span>
                  {textoDeCentavos(item.totalCentavos)}
                </TableCell>
                <TableCell className="flex justify-between gap-3 py-1 text-xs tabular-nums md:table-cell md:py-3 md:text-right">
                  <span className="text-muted-foreground md:hidden">{T.colunaTeto}</span>
                  {item.tetoCentavos === null || item.tetoCentavos === undefined
                    ? T.semTeto
                    : textoDeCentavos(item.tetoCentavos)}
                </TableCell>
                <TableCell className="flex justify-between gap-3 py-1 text-xs tabular-nums md:table-cell md:py-3 md:text-right">
                  <span className="text-muted-foreground md:hidden">{T.colunaPercentual}</span>
                  {textoDoPercentual(item.percentual)}
                </TableCell>
                <TableCell className="block py-1 md:table-cell md:py-3">
                  <Badge
                    className="max-w-full"
                    variant={situacao.liberada ? 'success' : 'destructive'}
                  >
                    <Icone aria-hidden="true" />
                    <TextoCortado className="truncate">{situacao.texto}</TextoCortado>
                  </Badge>
                </TableCell>
                <TableCell className="block py-1 md:table-cell md:py-3 md:text-right">
                  <Button
                    aria-label={`${T.editarTeto}: ${item.nome}`}
                    className="text-muted-foreground hover:text-foreground"
                    onClick={() => onEditar(item)}
                    size="sm"
                    type="button"
                    variant="ghost"
                  >
                    {T.editarTeto}
                  </Button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
