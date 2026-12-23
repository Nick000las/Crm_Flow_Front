/**
 * @file Aba "Pagamentos" do tenant: lista do admin (`GET /admin/tenants/:id/pagamentos`, com a
 * observação interna) e o lançamento de pagamento manual.
 */
import { useState } from 'react';
import { Plus, ReceiptText } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { EmptyState } from '@/components/empty-state';
import { TableSkeleton } from '@/components/loading-skeletons';
import { LoadingState } from '@/components/loading-state';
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
import { textoDeCentavos } from '@/lib/dinheiro';

import { usePagamentosAdmin } from '../hooks/use-pagamentos-admin';
import { formatarData, getFormaLabel, getStatusPagamentoLabel } from '../lib/pagamentos';
import { LancarPagamentoDialog } from './lancar-pagamento-dialog';

const VARIANTE_DO_STATUS = {
  paga: 'success',
  pendente: 'warning',
  falhou: 'destructive',
  estornada: 'secondary',
};

function TabelaPagamentos({ itens }) {
  return (
    <div className="theme-data-table overflow-x-auto rounded-xl border border-border">
      <Table aria-label="Pagamentos do tenant">
        <TableHeader>
          <TableRow>
            <TableHead scope="col">Vencimento</TableHead>
            <TableHead scope="col">Pago em</TableHead>
            <TableHead className="text-right" scope="col">
              Valor
            </TableHead>
            <TableHead scope="col">Forma</TableHead>
            <TableHead scope="col">Status</TableHead>
            <TableHead scope="col">Observação</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {itens.map((pagamento) => (
            <TableRow key={pagamento.id}>
              <TableCell className="tabular-nums">{formatarData(pagamento.vencimento)}</TableCell>
              <TableCell className="tabular-nums">{formatarData(pagamento.pagoEm)}</TableCell>
              <TableCell className="text-right font-medium tabular-nums">
                {textoDeCentavos(pagamento.valorCentavos)}
              </TableCell>
              <TableCell>{getFormaLabel(pagamento.forma)}</TableCell>
              <TableCell>
                <Badge variant={VARIANTE_DO_STATUS[pagamento.status] ?? 'outline'}>
                  {getStatusPagamentoLabel(pagamento.status)}
                </Badge>
              </TableCell>
              <TableCell className="min-w-48 whitespace-normal text-muted-foreground">
                {pagamento.observacao || '—'}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

/** @param {{ adminApi: object, tenant: { id: string, nome: string }, onLancado: () => void }} props `onLancado`: pagar pode reativar a empresa */
export function TenantPagamentosTab({ adminApi, tenant, onLancado }) {
  const { itens, carregando, atualizando, erro, recarregar } = usePagamentosAdmin(
    adminApi,
    tenant.id,
  );
  const [lancando, setLancando] = useState(false);

  const botaoLancar = (
    <Button onClick={() => setLancando(true)} type="button">
      <Plus aria-hidden="true" />
      Lançar pagamento
    </Button>
  );

  let conteudo;

  if (carregando) {
    conteudo = <TableSkeleton columns={6} rows={4} label="Carregando pagamentos…" />;
  } else if (erro && itens.length === 0) {
    conteudo = <ApiErrorAlert error={erro} id="admin-tenant-pagamentos-erro" />;
  } else if (itens.length === 0) {
    conteudo = (
      <EmptyState
        description="Os pagamentos lançados para este tenant aparecem aqui."
        icon={ReceiptText}
        title="Nenhum pagamento lançado"
      />
    );
  } else {
    conteudo = <TabelaPagamentos itens={itens} />;
  }

  return (
    <div className="grid gap-4" aria-busy={atualizando}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Do vencimento mais recente ao mais antigo. A observação é interna.
        </p>
        {botaoLancar}
      </div>

      {erro && itens.length > 0 && <ApiErrorAlert error={erro} id="admin-tenant-pagamentos-erro" />}
      {atualizando && <LoadingState inline label="Atualizando pagamentos…" />}
      {conteudo}

      <LancarPagamentoDialog
        adminApi={adminApi}
        onLancado={() => {
          recarregar();
          onLancado();
        }}
        onOpenChange={setLancando}
        open={lancando}
        tenant={tenant}
      />
    </div>
  );
}
