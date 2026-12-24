/**
 * @file Lista de oportunidades por trás de um número. Valores à direita, em mono; `null` vira
 * "—".
 */
import { Link } from 'react-router-dom';

import { TextoCortado } from '@/components/texto-cortado';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Table, TableBody, TableCell, TableColumnsHeader, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';

import { celulaDaLista } from '../../lib/forecast-vista';
import { modeloDaPrevisao } from '../../lib/modelos-de-tabela';
import { EM_CARTOES } from '../../lib/tabela-em-cartoes';

/**
 * @typedef {{
 *   ids: Set<string>,
 *   cheia: boolean,
 *   alternar: (item: object) => void,
 *   alternarPagina: (itens: object[]) => void,
 * }} SelecaoDoForecast  mesma forma de `useSelecaoLeads(...).tabela`
 */

function SelecionarPagina({ selecao, itens }) {
  const marcados = itens.filter((item) => selecao.ids.has(item.id)).length;
  const todos = itens.length > 0 && marcados === itens.length;

  return (
    <Checkbox
      aria-label="Selecionar esta página"
      checked={todos}
      disabled={!todos && selecao.cheia}
      indeterminate={marcados > 0 && !todos}
      onCheckedChange={() => selecao.alternarPagina(itens)}
    />
  );
}

/**
 * Lista de oportunidades por trás de um número. Valores à direita, em mono;
 * `null` vira "—".
 *
 * @param {{
 *   itens: object[],
 *   colunas: import('../../lib/forecast-vista').ColunaForecast[],
 *   nomePorId: Map<string, string>,
 *   linkDoLead: (item: object) => string,
 *   selecao?: SelecaoDoForecast | null,
 * }} props
 */
export function TabelaForecast({ itens, colunas, nomePorId, linkDoLead, selecao = null }) {
  const modelo = modeloDaPrevisao(colunas, { comSelecao: Boolean(selecao) });

  return (
    <Card layout="plain" className="overflow-x-auto">
      {/* No celular não há títulos: marcar a página fica acima dos cartões. */}
      {selecao && (
        <div className="flex items-center gap-2 border-b border-border px-3 py-2.5 text-sm md:hidden">
          <SelecionarPagina itens={itens} selecao={selecao} />
          <span aria-hidden="true">Selecionar esta página</span>
        </div>
      )}
      <Table className={EM_CARTOES.tabela} modelo={modelo}>
        <TableColumnsHeader
          modelo={modelo}
          titulo={({ id }) =>
            id === 'selecao' && <SelecionarPagina itens={itens} selecao={selecao} />
          }
        />
        <TableBody>
          {itens.map((item) => {
            const marcado = selecao?.ids.has(item.id) ?? false;

            return (
              <TableRow
                className={cn(EM_CARTOES.linha, 'max-md:items-start')}
                data-state={marcado ? 'selected' : undefined}
                key={item.id}
              >
                {selecao && (
                  <TableCell className={cn(EM_CARTOES.celula, 'max-md:pr-0')} data-selecao>
                    <Checkbox
                      aria-label={`Selecionar ${item.pessoa}`}
                      checked={marcado}
                      disabled={!marcado && selecao.cheia}
                      onCheckedChange={() => selecao.alternar(item)}
                    />
                  </TableCell>
                )}
                {colunas.map((coluna) => {
                  const texto = celulaDaLista(item, coluna, nomePorId);

                  return (
                    <TableCell
                      className={cn(
                        coluna.numerica && 'tabular-nums md:text-right',
                        EM_CARTOES.celula,
                        coluna.id === 'pessoa'
                          ? 'font-medium max-md:basis-3/4 max-md:grow md:font-normal'
                          : 'max-md:basis-[calc(50%-0.5rem)]',
                      )}
                      key={coluna.id}
                    >
                      {coluna.id !== 'pessoa' && (
                        <span aria-hidden="true" className={cn('block', EM_CARTOES.rotulo)}>
                          {coluna.rotulo}
                        </span>
                      )}
                      {coluna.id === 'pessoa' ? (
                        <Link
                          className="block underline-offset-4 outline-none hover:underline focus-visible:underline focus-visible:ring-2 focus-visible:ring-ring/50"
                          to={linkDoLead(item)}
                        >
                          <TextoCortado className="block md:truncate">{texto ?? '—'}</TextoCortado>
                        </Link>
                      ) : (
                        <TextoCortado className="block md:truncate">{texto ?? '—'}</TextoCortado>
                      )}
                    </TableCell>
                  );
                })}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </Card>
  );
}
