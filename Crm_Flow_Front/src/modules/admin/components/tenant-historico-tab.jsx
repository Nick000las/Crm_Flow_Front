/**
 * @file Aba "Histórico" do tenant: trocas de status, origem da cobrança e fim do trial, com motivo e autor
 * (`GET /admin/tenants/:id/alteracoes`). Só o MASTER vê.
 */
import { History } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { EmptyState } from '@/components/empty-state';
import { TableSkeleton } from '@/components/loading-skeletons';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

import { useAlteracoes } from '../hooks/use-alteracoes';
import { autorDaAlteracao, descreverAlteracao, formatarDataHora } from '../lib/alteracoes';

/** @param {{ adminApi: { get: Function }, tenantId: string, fuso?: string | null }} props */
export function TenantHistoricoTab({ adminApi, tenantId, fuso = null }) {
  const { itens, carregando, erro } = useAlteracoes(adminApi, tenantId);

  if (carregando) {
    return <TableSkeleton columns={5} rows={4} label="Carregando histórico…" />;
  }

  if (erro) {
    return <ApiErrorAlert error={erro} id="admin-tenant-historico-erro" />;
  }

  if (itens.length === 0) {
    return (
      <EmptyState
        description="As trocas de status, de origem da cobrança e do fim do trial aparecem aqui, com o motivo."
        icon={History}
        title="Nenhuma alteração registrada"
      />
    );
  }

  return (
    <div className="theme-data-table overflow-x-auto rounded-xl border border-border">
      <Table aria-label="Histórico de alterações do tenant">
        <TableHeader>
          <TableRow>
            <TableHead scope="col">Data</TableHead>
            <TableHead scope="col">Campo</TableHead>
            <TableHead scope="col">Alteração</TableHead>
            <TableHead scope="col">Motivo</TableHead>
            <TableHead scope="col">Autor</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {itens.map((item) => {
            const { campo, de, para } = descreverAlteracao(item, { fuso });

            return (
              <TableRow key={item.id}>
                <TableCell className="whitespace-nowrap tabular-nums">
                  {formatarDataHora(item.criadoEm)}
                </TableCell>
                <TableCell className="whitespace-nowrap">{campo}</TableCell>
                <TableCell className="whitespace-nowrap">
                  {de} → <span className="font-medium">{para}</span>
                </TableCell>
                <TableCell className="min-w-64 whitespace-normal">{item.motivo}</TableCell>
                <TableCell className="whitespace-nowrap text-muted-foreground">
                  {autorDaAlteracao(item)}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
