/**
 * @file Registro das exportações (M5): quem, quando, o tipo, o formato, as linhas, as colunas e a
 * forma do filtro, paginado. Serve ao DONO (`/crm/exportacoes`) e ao MASTER
 * (`/admin/tenants/:id/exportacoes`).
 */
import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { FileDown } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { EmptyState } from '@/components/empty-state';
import { TableSkeleton } from '@/components/loading-skeletons';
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
import { formatarMomento } from '@/lib/status-plataforma';
import {
  resumirFiltroRegistrado,
  rotuloDoTipoDeExportacao,
  TAMANHO_REGISTRO,
} from '@/modules/crm/lib/exportacao';

/**
 * @param {{
 *   api: { get(path: string, options?: object): Promise<any> },
 *   path: string,
 * }} props `api` da sessão que lê (tenant ou painel)
 */
export function TabelaDeExportacoes({ api, path }) {
  const [pagina, setPagina] = useState(1);
  const query = useQuery({
    // Prefixo `['crm', 'exportacoes']`: exportar de novo recarrega o registro do DONO.
    queryKey: ['crm', 'exportacoes', path, pagina],
    queryFn: ({ signal }) =>
      api.get(`${path}?pagina=${pagina}&tamanho=${TAMANHO_REGISTRO}`, { signal }),
    placeholderData: keepPreviousData,
  });
  const itens = Array.isArray(query.data?.itens) ? query.data.itens : [];
  const total = Number(query.data?.total) || 0;
  const paginas = Math.max(1, Math.ceil(total / TAMANHO_REGISTRO));

  if (query.isPending) {
    return <TableSkeleton columns={7} label="Carregando exportações…" rows={5} />;
  }

  if (query.error && itens.length === 0) {
    return <ApiErrorAlert error={query.error} title="Não foi possível carregar o registro" />;
  }

  if (itens.length === 0) {
    return (
      <EmptyState
        description="Cada exportação fica registrada aqui, com quem exportou e o que saiu. Os dados exportados não são guardados."
        icon={FileDown}
        title="Nenhuma exportação ainda"
      />
    );
  }

  return (
    <div aria-busy={query.isFetching} className="grid gap-3">
      <div className="theme-data-table overflow-x-auto rounded-xl border border-border">
        <Table aria-label="Registro de exportações">
          <TableHeader>
            <TableRow>
              <TableHead scope="col">Quando</TableHead>
              <TableHead scope="col">Quem</TableHead>
              <TableHead scope="col">Tipo</TableHead>
              <TableHead scope="col">Formato</TableHead>
              <TableHead className="text-right" scope="col">
                Linhas
              </TableHead>
              <TableHead scope="col">Colunas</TableHead>
              <TableHead scope="col">Filtro</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {itens.map((item) => {
              const colunas = Array.isArray(item.colunas) ? item.colunas : [];

              return (
                <TableRow key={item.id}>
                  <TableCell className="whitespace-nowrap tabular-nums">
                    {formatarMomento(item.criadoEm)}
                  </TableCell>
                  <TableCell>{item.usuarioNome ?? '—'}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{rotuloDoTipoDeExportacao(item.tipo)}</Badge>
                  </TableCell>
                  <TableCell className="font-mono text-xs uppercase">
                    {item.formato ?? '—'}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {Number(item.quantidade ?? 0).toLocaleString('pt-BR')}
                  </TableCell>
                  <TableCell
                    className="text-xs text-muted-foreground tabular-nums"
                    title={colunas.join(', ') || undefined}
                  >
                    {colunas.length === 0
                      ? 'Padrão'
                      : `${colunas.length} ${colunas.length === 1 ? 'coluna' : 'colunas'}`}
                  </TableCell>
                  <TableCell className="max-w-72 text-xs text-muted-foreground">
                    {resumirFiltroRegistrado(item.filtro)}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <span className="tabular-nums">
          {total.toLocaleString('pt-BR')} {total === 1 ? 'exportação' : 'exportações'}
        </span>
        {paginas > 1 && (
          <div className="flex items-center gap-2">
            <span className="tabular-nums">
              Página {pagina} de {paginas}
            </span>
            <Button
              disabled={pagina <= 1}
              onClick={() => setPagina((atual) => atual - 1)}
              size="sm"
              type="button"
              variant="outline"
            >
              Anterior
            </Button>
            <Button
              disabled={pagina >= paginas}
              onClick={() => setPagina((atual) => atual + 1)}
              size="sm"
              type="button"
              variant="outline"
            >
              Próxima
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
