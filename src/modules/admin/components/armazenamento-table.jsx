/**
 * @file Tabela de consumo de armazenamento por empresa na área master (`/admin/armazenamento`),
 * preservando a ordem recebida da API com linhas clicáveis para o detalhe do tenant.
 */
import { HardDrive } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

import { ModulePlaceholder } from '@/components/module-placeholder';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

import { formatarBytes, textoDosArquivos } from '../lib/armazenamento';
import { TEXTOS_ARMAZENAMENTO as T } from '../lib/armazenamento-textos';

/** Uso por empresa, na ordem da resposta (maior uso primeiro, do back). */
export function ArmazenamentoTable({ porTenant }) {
  const navigate = useNavigate();

  if (porTenant.length === 0) {
    return (
      <ModulePlaceholder description={T.vazioDescricao} icon={HardDrive} title={T.vazioTitulo} />
    );
  }

  return (
    <div className="theme-data-table overflow-x-auto rounded-xl border border-border">
      <Table aria-label={T.ariaTabela}>
        <TableHeader>
          <TableRow>
            <TableHead scope="col">{T.colunaEmpresa}</TableHead>
            <TableHead className="text-right" scope="col">
              {T.colunaTamanho}
            </TableHead>
            <TableHead className="text-right" scope="col">
              {T.colunaArquivos}
            </TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {porTenant.map((item) => (
            <TableRow
              className="cursor-pointer hover:bg-muted/40"
              data-interactive="true"
              key={item.tenantId}
              onClick={(event) => {
                if (event.target instanceof Element && event.target.closest('a, button')) {
                  return;
                }

                navigate(`/admin/tenants/${item.tenantId}`);
              }}
            >
              <TableCell className="font-medium whitespace-normal wrap-anywhere">
                <Link
                  className="underline-offset-4 outline-none hover:underline focus-visible:underline"
                  to={`/admin/tenants/${item.tenantId}`}
                >
                  {item.nome}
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
        </TableBody>
      </Table>
    </div>
  );
}
