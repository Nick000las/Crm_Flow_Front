/**
 * @file Aba "Aceites legais" do tenant (`GET /admin/tenants/:id/aceites-legais`): prova
 * jurídica de quem aceitou cada versão, com IP e user-agent. Continua existindo após a exclusão.
 */
import { FileCheck } from 'lucide-react';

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
import { rotuloDoDocumento } from '@/lib/legal';

import { useAdminLista } from '../hooks/use-admin-lista';
import { formatarDataHora } from '../lib/alteracoes';

/** @param {{ adminApi: { get: Function }, tenantId: string }} props */
export function TenantAceitesTab({ adminApi, tenantId }) {
  const { itens, carregando, erro } = useAdminLista(
    adminApi,
    `/admin/tenants/${encodeURIComponent(tenantId)}/aceites-legais`,
  );

  if (carregando) {
    return <TableSkeleton columns={6} rows={4} label="Carregando aceites…" />;
  }

  if (erro) {
    return <ApiErrorAlert error={erro} id="admin-tenant-aceites-erro" />;
  }

  if (itens.length === 0) {
    return (
      <EmptyState
        description="Os aceites de termos, privacidade, DPA e termos de IA desta conta aparecem aqui."
        icon={FileCheck}
        title="Nenhum aceite registrado"
      />
    );
  }

  return (
    <div className="theme-data-table overflow-x-auto rounded-xl border border-border">
      <Table aria-label="Aceites legais do tenant">
        <TableHeader>
          <TableRow>
            <TableHead scope="col">Documento</TableHead>
            <TableHead scope="col">Quem aceitou</TableHead>
            <TableHead scope="col">Papel</TableHead>
            <TableHead scope="col">Data</TableHead>
            <TableHead scope="col">IP</TableHead>
            <TableHead scope="col">User-agent</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {itens.map((item) => (
            <TableRow key={item.id}>
              <TableCell className="whitespace-nowrap">
                {rotuloDoDocumento(item.tipo)}{' '}
                <span className="text-muted-foreground tabular-nums">v{item.versao}</span>
              </TableCell>
              <TableCell>{item.usuarioEmail ?? '—'}</TableCell>
              <TableCell>{item.papel ?? '—'}</TableCell>
              <TableCell className="whitespace-nowrap tabular-nums">
                {formatarDataHora(item.aceitoEm)}
              </TableCell>
              <TableCell className="font-mono text-xs">{item.ip ?? '—'}</TableCell>
              <TableCell
                className="max-w-64 truncate text-xs text-muted-foreground"
                title={item.userAgent ?? undefined}
              >
                {item.userAgent ?? '—'}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
