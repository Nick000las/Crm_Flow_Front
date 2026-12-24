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
import { Table, TableCell, TableColumnsHeader, TableRow } from '@/components/ui/table';
import { useEsperou } from '@/hooks/use-esperou';
import { textoDeCentavos } from '@/lib/dinheiro';
import { textoDoPercentual } from '@/lib/uso-da-cota';
import { cn } from '@/lib/utils';
import { CorpoDaTabela } from '@/modules/crm/components/corpo-da-tabela';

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
  // A tabela que volta de um filtro sem resultado entra; a que já veio pronta entra com a tela.
  const vazia = useEsperou(itens.length === 0);

  if (itens.length === 0) {
    return (
      <TabelaVazia modelo={MODELO_USO_DE_IA}>
        <ModulePlaceholder description={T.vazioDescricao} icon={Sparkles} title={T.vazioTitulo} />
      </TabelaVazia>
    );
  }

  return (
    <div
      className={cn(
        'theme-data-table overflow-x-auto rounded-xl border border-border',
        vazia && 'flow-aparece',
      )}
    >
      <Table
        aria-label={T.ariaTabela}
        className="block max-md:[&>tbody]:block md:table"
        modelo={MODELO_USO_DE_IA}
      >
        <TableColumnsHeader className="hidden md:table-header-group" modelo={MODELO_USO_DE_IA} />

        <CorpoDaTabela id="uso-ia" ordem={itens.map((item) => item.tenantId)}>
          {itens.map((item) => {
            const situacao = situacaoDoTenant(item);
            const Icone = situacao.liberada ? CircleCheck : Ban;

            return (
              <TableRow
                className="grid grid-cols-1 py-2 hover:bg-muted/40 md:table-row md:py-0"
                data-item-animado={item.tenantId}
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
        </CorpoDaTabela>
      </Table>
    </div>
  );
}
