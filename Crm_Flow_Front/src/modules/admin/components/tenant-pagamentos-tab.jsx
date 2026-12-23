/**
 * @file Aba "Pagamentos" do tenant: lista do admin (`GET /admin/tenants/:id/pagamentos`, com a
 * observação interna), o lançamento de pagamento manual e o desfazer dele, com motivo (M9.6).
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
import {
  formatarData,
  getFormaLabel,
  getStatusPagamentoLabel,
  podeDesfazerPagamento,
  STATUS_ESTORNADA,
} from '../lib/pagamentos';
import { LancarPagamentoDialog } from './lancar-pagamento-dialog';
import { MotivoDialog } from './motivo-dialog';

const VARIANTE_DO_STATUS = {
  paga: 'success',
  pendente: 'warning',
  falhou: 'destructive',
  [STATUS_ESTORNADA]: 'secondary',
};

/** O desfeito fica riscado: não entra em conta nenhuma. */
function Valor({ pagamento }) {
  const { valorCentavos, reembolsadoCentavos, status } = pagamento;

  return (
    <>
      {status === STATUS_ESTORNADA ? (
        <s className="text-muted-foreground">{textoDeCentavos(valorCentavos)}</s>
      ) : (
        textoDeCentavos(valorCentavos)
      )}
      {reembolsadoCentavos > 0 && (
        <span className="block text-xs font-normal text-muted-foreground">
          Reembolsado: {textoDeCentavos(reembolsadoCentavos)}
        </span>
      )}
    </>
  );
}

function TabelaPagamentos({ itens, onDesfazer }) {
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
            <TableHead scope="col">
              <span className="sr-only">Ações</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {itens.map((pagamento) => (
            <TableRow key={pagamento.id}>
              <TableCell className="tabular-nums">{formatarData(pagamento.vencimento)}</TableCell>
              <TableCell className="tabular-nums">{formatarData(pagamento.pagoEm)}</TableCell>
              <TableCell className="text-right font-medium tabular-nums">
                <Valor pagamento={pagamento} />
              </TableCell>
              <TableCell>{getFormaLabel(pagamento.forma)}</TableCell>
              <TableCell>
                <Badge variant={VARIANTE_DO_STATUS[pagamento.status] ?? 'outline'}>
                  {getStatusPagamentoLabel(pagamento.status)}
                </Badge>
              </TableCell>
              <TableCell className="min-w-48 whitespace-normal text-muted-foreground">
                {pagamento.observacao || (!pagamento.motivoEstorno && '—')}
                {pagamento.motivoEstorno && (
                  <span className="block">Motivo do estorno: {pagamento.motivoEstorno}</span>
                )}
              </TableCell>
              <TableCell className="text-right">
                {podeDesfazerPagamento(pagamento) && (
                  <Button
                    onClick={() => onDesfazer(pagamento)}
                    size="sm"
                    type="button"
                    variant="ghost"
                  >
                    Desfazer
                    <span className="sr-only">
                      {' '}
                      o pagamento de {textoDeCentavos(pagamento.valorCentavos)}, vencimento{' '}
                      {formatarData(pagamento.vencimento)}
                    </span>
                  </Button>
                )}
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
  const [desfazendo, setDesfazendo] = useState(null);

  async function desfazer(motivo) {
    try {
      await adminApi.post(
        `/admin/tenants/${encodeURIComponent(tenant.id)}/pagamentos/${encodeURIComponent(desfazendo.id)}/desfazer`,
        { motivo },
      );

      setDesfazendo(null);
    } finally {
      // Também no erro: o 409 diz que a lista está velha.
      recarregar();
    }
  }

  const botaoLancar = (
    <Button onClick={() => setLancando(true)} type="button">
      <Plus aria-hidden="true" />
      Lançar pagamento
    </Button>
  );

  let conteudo;

  if (carregando) {
    conteudo = <TableSkeleton columns={7} rows={4} label="Carregando pagamentos…" />;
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
    conteudo = <TabelaPagamentos itens={itens} onDesfazer={setDesfazendo} />;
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
      <MotivoDialog
        confirmLabel="Desfazer pagamento"
        description="Use só se ele foi lançado por engano. Continua nesta lista como estornado e some da conta da empresa."
        destino="Fica junto do pagamento, nesta lista."
        destructive
        onConfirm={desfazer}
        onOpenChange={(aberto) => !aberto && setDesfazendo(null)}
        open={Boolean(desfazendo)}
        title={`Desfazer o pagamento de ${textoDeCentavos(desfazendo?.valorCentavos)}?`}
      />
    </div>
  );
}
