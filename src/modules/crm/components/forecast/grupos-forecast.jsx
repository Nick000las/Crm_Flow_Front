/**
 * @file Resumo por grupo (responsável ou status), uma linha por grupo. Sem valor, as células
 * mostram contagens e não há coluna de previsto.
 */
import { TextoCortado } from '@/components/texto-cortado';
import { Card } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableColumnsHeader, TableRow } from '@/components/ui/table';

import { AGRUPAR_FORECAST } from '../../constants';
import { rotuloCurtoDoMes } from '../../lib/forecast-textos';
import { modeloDosGrupos } from '../../lib/modelos-de-tabela';

/**
 * Resumo por grupo (responsável ou status), uma linha por grupo. Sem valor, as
 * células mostram contagens e não há coluna de previsto.
 *
 * @param {{
 *   linhas: import('../../lib/forecast-vista').LinhaDeGrupo[],
 *   meses: { mes: string }[],
 *   agrupar: string,
 * }} props `meses` dá a ordem das colunas (os meses do gráfico)
 */
export function GruposForecast({ linhas, meses, agrupar }) {
  if (!linhas || linhas.length === 0) {
    return null;
  }

  const legenda = agrupar === AGRUPAR_FORECAST.STATUS ? 'Por etapa' : 'Por responsável';
  const comPrevisto = linhas.some((linha) => linha.previsto !== null);

  const modelo = modeloDosGrupos(agrupar === AGRUPAR_FORECAST.STATUS ? 'Etapa' : 'Responsável', [
    ...(comPrevisto ? [{ id: 'previsto', rotulo: 'Previsto' }] : []),
    ...meses.map((m) => ({ id: m.mes, rotulo: rotuloCurtoDoMes(m.mes) })),
  ]);

  return (
    <Card layout="plain" className="overflow-x-auto">
      <Table modelo={modelo}>
        <caption className="border-b border-border p-3 text-left text-sm font-medium">
          {legenda}
        </caption>
        <TableColumnsHeader modelo={modelo} />
        <TableBody>
          {linhas.map((linha) => {
            const textoPorMes = new Map(linha.meses.map((m) => [m.mes, m.texto]));

            return (
              <TableRow key={linha.chave ?? 'sem-responsavel'}>
                <TableCell className="font-medium" scope="row">
                  <TextoCortado className="block truncate">{linha.rotulo}</TextoCortado>
                </TableCell>
                {comPrevisto && (
                  <TableCell className="text-right tabular-nums">{linha.previsto ?? '—'}</TableCell>
                )}
                {meses.map((m) => (
                  <TableCell className="text-right tabular-nums" key={m.mes}>
                    {textoPorMes.get(m.mes) ?? '—'}
                  </TableCell>
                ))}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </Card>
  );
}
