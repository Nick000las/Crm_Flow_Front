/**
 * @file Tabela de consumo mensal de IA por empresa na área master (`/admin/uso-ia`),
 * preservando a ordem da resposta com ação direta de ajuste de teto.
 */
import { Ban, CircleCheck, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';

import { ModulePlaceholder } from '@/components/module-placeholder';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { textoDeCentavos } from '@/lib/dinheiro';
import { textoDoPercentual } from '@/lib/uso-da-cota';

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
      <ModulePlaceholder description={T.vazioDescricao} icon={Sparkles} title={T.vazioTitulo} />
    );
  }

  return (
    <div className="theme-data-table overflow-x-auto rounded-xl border border-border">
      <Table aria-label={T.ariaTabela} className="block md:table">
        <TableHeader className="hidden md:table-header-group">
          <TableRow>
            <TableHead scope="col">{T.colunaEmpresa}</TableHead>
            <TableHead className="text-right" scope="col">
              {T.colunaGasto}
            </TableHead>
            <TableHead className="text-right" scope="col">
              {T.colunaTeto}
            </TableHead>
            <TableHead className="text-right" scope="col">
              {T.colunaPercentual}
            </TableHead>
            <TableHead scope="col">{T.colunaSituacao}</TableHead>
            <TableHead className="text-right" scope="col">
              {T.colunaAcoes}
            </TableHead>
          </TableRow>
        </TableHeader>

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
                    className="underline-offset-4 outline-none hover:underline focus-visible:underline"
                    to={`/admin/tenants/${item.tenantId}`}
                  >
                    {item.nome}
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
                  <Badge variant={situacao.liberada ? 'success' : 'destructive'}>
                    <Icone aria-hidden="true" />
                    {situacao.texto}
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
