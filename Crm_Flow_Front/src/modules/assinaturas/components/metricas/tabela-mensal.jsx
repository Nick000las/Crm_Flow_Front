/**
 * @file Tabela das métricas (M9.7) com um mês por linha, do atual para o mais antigo, e o mês marcado
 * quando está em andamento ou incompleto.
 */
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { rotuloCurtoDoMes, rotuloDoMes } from '@/modules/crm/lib/forecast-textos';

import { selosDoMes } from '../../lib/metricas';

/** @param {{ mes: { fechado: boolean, parcial: boolean } }} props */
export function SelosDoMes({ mes }) {
  return selosDoMes(mes).map(({ rotulo, variante }) => (
    <Badge key={rotulo} variant={variante}>
      {rotulo}
    </Badge>
  ));
}

/**
 * @param {{ rotulo: string, colunas: string[], meses: any[],
 *   celulas: (mes: any) => { texto: string, detalhe?: string | null, forte?: boolean }[] }} props
 */
export function TabelaMensal({ rotulo, colunas, meses, celulas }) {
  return (
    <div className="theme-data-table overflow-x-auto rounded-xl border border-border">
      <Table aria-label={rotulo}>
        <TableHeader>
          <TableRow>
            <TableHead scope="col">Mês</TableHead>
            {colunas.map((coluna) => (
              <TableHead className="px-2 text-right whitespace-normal" key={coluna} scope="col">
                {coluna}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {[...meses].reverse().map((mes) => (
            <TableRow key={mes.mes}>
              <th className="px-3 py-2.5 text-left font-medium whitespace-nowrap" scope="row">
                <span aria-hidden="true">{rotuloCurtoDoMes(mes.mes)}</span>
                <span className="sr-only">{rotuloDoMes(mes.mes)}</span>
                <span className="mt-1 flex flex-wrap gap-1 empty:hidden">
                  <SelosDoMes mes={mes} />
                </span>
              </th>
              {celulas(mes).map(({ texto, detalhe, forte }, indice) => (
                <TableCell className="px-2 text-right tabular-nums" key={colunas[indice]}>
                  <span className={forte ? 'font-semibold' : undefined}>{texto}</span>
                  {detalhe && (
                    <span className="block text-xs whitespace-normal text-muted-foreground">
                      {detalhe}
                    </span>
                  )}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
