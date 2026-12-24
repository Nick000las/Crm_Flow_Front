/**
 * @file Tabela de consumo de armazenamento por empresa na área master (`/admin/armazenamento`),
 * preservando a ordem recebida da API com linhas clicáveis para o detalhe do tenant.
 */
import { HardDrive } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

import { TabelaVazia } from '@/components/loading-skeletons';
import { ModulePlaceholder } from '@/components/module-placeholder';
import { TextoCortado } from '@/components/texto-cortado';
import { Table, TableCell, TableColumnsHeader, TableRow } from '@/components/ui/table';
import { useEsperou } from '@/hooks/use-esperou';
import { cn } from '@/lib/utils';
import { CorpoDaTabela } from '@/modules/crm/components/corpo-da-tabela';

import { formatarBytes, textoDosArquivos } from '../lib/armazenamento';
import { TEXTOS_ARMAZENAMENTO as T } from '../lib/armazenamento-textos';
import { MODELO_ARMAZENAMENTO } from '../lib/modelos-de-tabela';

/** Uso por empresa, na ordem da resposta (maior uso primeiro, do back). */
export function ArmazenamentoTable({ porTenant }) {
  const navigate = useNavigate();

  // A tabela que volta de um filtro sem resultado entra; a que já veio pronta entra com a tela.
  const vazia = useEsperou(porTenant.length === 0);

  if (porTenant.length === 0) {
    return (
      <TabelaVazia modelo={MODELO_ARMAZENAMENTO}>
        <ModulePlaceholder description={T.vazioDescricao} icon={HardDrive} title={T.vazioTitulo} />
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
      <Table aria-label={T.ariaTabela} modelo={MODELO_ARMAZENAMENTO}>
        <TableColumnsHeader modelo={MODELO_ARMAZENAMENTO} />

        <CorpoDaTabela id="armazenamento" ordem={porTenant.map((item) => item.tenantId)}>
          {porTenant.map((item) => (
            <TableRow
              className="cursor-pointer hover:bg-muted/40"
              data-interactive="true"
              data-item-animado={item.tenantId}
              key={item.tenantId}
              onClick={(event) => {
                if (event.target instanceof Element && event.target.closest('a, button')) {
                  return;
                }

                navigate(`/admin/tenants/${item.tenantId}`);
              }}
            >
              <TableCell className="font-medium">
                <Link
                  className="block underline-offset-4 outline-none hover:underline focus-visible:underline"
                  to={`/admin/tenants/${item.tenantId}`}
                >
                  <TextoCortado className="block truncate">{item.nome}</TextoCortado>
                </Link>
              </TableCell>
              <TableCell className="text-right text-xs tabular-nums">
                {formatarBytes(item.bytes)}
              </TableCell>
              <TableCell className="text-right text-xs tabular-nums">
                {textoDosArquivos(item.arquivos)}
              </TableCell>
            </TableRow>
          ))}
        </CorpoDaTabela>
      </Table>
    </div>
  );
}
