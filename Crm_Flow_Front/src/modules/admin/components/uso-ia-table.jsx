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
      <Table aria-label={T.ariaTabela}>
        <TableHeader>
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

        <TableBody>
          {itens.map((item) => {
            const situacao = situacaoDoTenant(item);
            const Icone = situacao.liberada ? CircleCheck : Ban;

            return (
              <TableRow className="hover:bg-muted/40" key={item.tenantId}>
                <TableCell className="font-medium">
                  <Link
                    className="underline-offset-4 outline-none hover:underline focus-visible:underline"
                    to={`/admin/tenants/${item.tenantId}`}
                  >
                    {item.nome}
                  </Link>
                </TableCell>
                <TableCell className="text-right text-xs tabular-nums">
                  {textoDeCentavos(item.totalCentavos)}
                </TableCell>
                <TableCell className="text-right text-xs tabular-nums">
                  {item.tetoCentavos === null || item.tetoCentavos === undefined
                    ? T.semTeto
                    : textoDeCentavos(item.tetoCentavos)}
                </TableCell>
                <TableCell className="text-right text-xs tabular-nums">
                  {textoDoPercentual(item.percentual)}
                </TableCell>
                <TableCell>
                  <Badge variant={situacao.liberada ? 'success' : 'destructive'}>
                    <Icone aria-hidden="true" />
                    {situacao.texto}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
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
