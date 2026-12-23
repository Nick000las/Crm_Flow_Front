/**
 * @file Assertividade por responsável do mês aberto. "Sem responsável" e "Responsável removido"
 * são linhas comuns, sem link.
 */
import { TextoCortado } from '@/components/texto-cortado';
import { Card } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableColumnsHeader, TableRow } from '@/components/ui/table';

import { TEXTOS_ASSERTIVIDADE } from '../../../lib/assertividade-textos';
import { MODELO_ASSERTIVIDADE } from '../../../lib/modelos-de-tabela';

/**
 * Assertividade por responsável do mês aberto. "Sem responsável" e
 * "Responsável removido" são linhas comuns, sem link.
 *
 * @param {{
 *   titulo: string,
 *   linhas: import('../../../lib/assertividade-vista').LinhaResponsavel[],
 * }} props
 */
export function TabelaPorResponsavel({ titulo, linhas }) {
  const vazia = !linhas || linhas.length === 0;

  return (
    <Card layout="plain" className="overflow-x-auto">
      <Table modelo={MODELO_ASSERTIVIDADE}>
        <caption className="border-b border-border p-3 text-left text-sm font-medium">
          {titulo}
        </caption>
        <TableColumnsHeader modelo={MODELO_ASSERTIVIDADE} />
        {vazia ? (
          <TableBody>
            <TableRow>
              <TableCell
                className="p-4 text-sm text-muted-foreground"
                colSpan={MODELO_ASSERTIVIDADE.colunas.length}
              >
                {TEXTOS_ASSERTIVIDADE.semResponsaveis}
              </TableCell>
            </TableRow>
          </TableBody>
        ) : (
          <TableBody>
            {linhas.map((linha) => (
              <TableRow key={linha.chave}>
                <TableCell className="font-medium" scope="row">
                  <TextoCortado className="block truncate">{linha.rotulo}</TextoCortado>
                </TableCell>
                <TableCell className="text-right tabular-nums">{linha.previsto}</TableCell>
                <TableCell className="text-right tabular-nums">{linha.realizado}</TableCell>
                <TableCell className="text-right">
                  <span className="tabular-nums">{linha.pct}</span>
                  {linha.rotuloFaixa && (
                    <span className="ml-2 text-xs text-muted-foreground">{linha.rotuloFaixa}</span>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        )}
      </Table>
    </Card>
  );
}
