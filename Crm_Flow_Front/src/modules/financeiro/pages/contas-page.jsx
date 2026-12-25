/**
 * @file Contas do financeiro (M7.1): saldos (inicial e atual), criar, editar, arquivar e reativar,
 * e as transferências entre contas, com estorno (riscada, com o motivo).
 */
import { useState } from 'react';
import { ArrowRightLeft, FileCheck2, Landmark, Pencil, Plus, Undo2 } from 'lucide-react';
import { Link } from 'react-router-dom';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { EmptyState } from '@/components/empty-state';
import { TableSkeleton } from '@/components/loading-skeletons';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { textoDeCentavos } from '@/lib/dinheiro';
import { formatarMomento } from '@/lib/status-plataforma';
import { cn } from '@/lib/utils';

import { atualizarConta, estornarTransferencia } from '../api/financeiro.api';
import { ContaDialog } from '../components/conta-dialog';
import { EstornoDialog } from '../components/estorno-dialog';
import { TransferenciaDialog } from '../components/transferencia-dialog';
import { useContas, useMutacaoFinanceira, useTransferencias } from '../hooks/use-financeiro';
import { formatarDia, ROTAS_FINANCEIRO, TAMANHO_LISTA } from '../lib/financeiro';

function Transferencias({ nomeDaConta }) {
  const [pagina, setPagina] = useState(1);
  const [aEstornar, setAEstornar] = useState(null);
  const lista = useTransferencias(`page=${pagina}&perPage=${TAMANHO_LISTA}`);
  const estornar = useMutacaoFinanceira((api, { transferenciaId, motivo }) =>
    estornarTransferencia(api, transferenciaId, motivo),
  );
  const itens = lista.data?.itens ?? [];
  const total = Number(lista.data?.total) || 0;
  const paginas = Math.max(1, Math.ceil(total / TAMANHO_LISTA));

  if (lista.isPending) {
    return <TableSkeleton columns={5} label="Carregando transferências…" rows={3} />;
  }

  if (lista.error && itens.length === 0) {
    return (
      <ApiErrorAlert error={lista.error} title="Não foi possível carregar as transferências" />
    );
  }

  if (itens.length === 0) {
    return <p className="text-sm text-muted-foreground">Nenhuma transferência ainda.</p>;
  }

  return (
    <div aria-busy={lista.isFetching} className="grid gap-3">
      <div className="theme-data-table overflow-x-auto rounded-xl border border-border">
        <Table aria-label="Transferências">
          <TableHeader>
            <TableRow>
              <TableHead data-coluna-auxiliar scope="col">
                Data
              </TableHead>
              <TableHead scope="col">De → Para</TableHead>
              <TableHead scope="col">Descrição</TableHead>
              <TableHead className="text-right" scope="col">
                Valor
              </TableHead>
              <TableHead scope="col">
                <span className="sr-only">Ações</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {itens.map((item) => {
              const estornada = Boolean(item.estornadaEm);

              return (
                <TableRow key={item.id}>
                  <TableCell
                    className={cn('whitespace-nowrap tabular-nums', estornada && 'line-through')}
                    data-coluna-auxiliar
                  >
                    {formatarDia(item.data)}
                  </TableCell>
                  <TableCell className={cn(estornada && 'line-through')}>
                    {nomeDaConta.get(item.contaOrigemId) ?? 'Conta'} →{' '}
                    {nomeDaConta.get(item.contaDestinoId) ?? 'Conta'}
                  </TableCell>
                  <TableCell>
                    <span className={cn(estornada && 'line-through')}>{item.descricao ?? '—'}</span>
                    {estornada && (
                      <p className="text-xs text-destructive">
                        Estornada em {formatarMomento(item.estornadaEm)}
                        {item.estornadaPor ? ` por ${item.estornadaPor}` : ''}
                        {item.motivoEstorno ? `: ${item.motivoEstorno}` : ''}
                      </p>
                    )}
                  </TableCell>
                  <TableCell className={cn('text-right tabular-nums', estornada && 'line-through')}>
                    {textoDeCentavos(item.valorCentavos)}
                  </TableCell>
                  <TableCell className="text-right">
                    {!estornada && (
                      <Button
                        onClick={() => setAEstornar(item)}
                        size="sm"
                        type="button"
                        variant="ghost"
                      >
                        <Undo2 aria-hidden="true" />
                        Estornar
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
      {paginas > 1 && (
        <div className="flex items-center justify-end gap-2 text-xs text-muted-foreground">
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
      <EstornoDialog
        descricao="A transferência fica no histórico, riscada, e os saldos das duas contas voltam."
        onConfirm={(motivo) => estornar.mutateAsync({ transferenciaId: aEstornar.id, motivo })}
        onOpenChange={(aberto) => !aberto && setAEstornar(null)}
        open={Boolean(aEstornar)}
        titulo="Estornar transferência?"
      />
    </div>
  );
}

export default function ContasPage() {
  const contasQuery = useContas();
  const [mostrarArquivadas, setMostrarArquivadas] = useState(false);
  const [editando, setEditando] = useState(null);
  const [criando, setCriando] = useState(false);
  const [transferindo, setTransferindo] = useState(false);
  const arquivar = useMutacaoFinanceira((api, { contaId, arquivada }) =>
    atualizarConta(api, contaId, { arquivada }),
  );
  const contas = contasQuery.data ?? [];
  const ativas = contas.filter((conta) => !conta.arquivada);
  const visiveis = mostrarArquivadas ? contas : ativas;
  const nomeDaConta = new Map(contas.map((conta) => [conta.id, conta.nome]));

  return (
    <>
      <PageHeader
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              disabled={ativas.length < 2}
              onClick={() => setTransferindo(true)}
              type="button"
              variant="outline"
            >
              <ArrowRightLeft aria-hidden="true" />
              Transferir
            </Button>
            <Button onClick={() => setCriando(true)} type="button">
              <Plus aria-hidden="true" />
              Nova conta
            </Button>
          </div>
        }
        description="Onde o dinheiro está: banco, caixa, carteira. As baixas e transferências movem os saldos."
        eyebrow="Financeiro"
        title="Contas"
      />

      <div className="mb-3 flex items-center justify-end">
        <label className="flex items-center gap-2 text-sm" htmlFor="contas-arquivadas">
          <Switch
            checked={mostrarArquivadas}
            id="contas-arquivadas"
            onCheckedChange={setMostrarArquivadas}
          />
          Mostrar arquivadas
        </label>
      </div>

      <ApiErrorAlert className="mb-3" error={arquivar.error} title="Não foi possível arquivar" />

      {contasQuery.isPending ? (
        <TableSkeleton columns={4} label="Carregando contas…" rows={3} />
      ) : contasQuery.error ? (
        <ApiErrorAlert error={contasQuery.error} title="Não foi possível carregar as contas" />
      ) : visiveis.length === 0 ? (
        <EmptyState
          description="Crie a primeira conta para registrar baixas e transferências."
          icon={Landmark}
          title="Nenhuma conta"
        />
      ) : (
        <div className="theme-data-table overflow-x-auto rounded-xl border border-border">
          <Table aria-label="Contas">
            <TableHeader>
              <TableRow>
                <TableHead scope="col">Conta</TableHead>
                <TableHead className="text-right" scope="col">
                  Saldo inicial
                </TableHead>
                <TableHead className="text-right" scope="col">
                  Saldo atual
                </TableHead>
                <TableHead scope="col">
                  <span className="sr-only">Ações</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visiveis.map((conta) => (
                <TableRow key={conta.id}>
                  <TableCell className="font-medium">
                    <span className="flex items-center gap-2">
                      {conta.nome}
                      {conta.arquivada && <Badge variant="outline">Arquivada</Badge>}
                    </span>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {textoDeCentavos(conta.saldoInicialCentavos)}
                  </TableCell>
                  <TableCell
                    className={cn(
                      'text-right font-medium tabular-nums',
                      conta.saldoAtualCentavos < 0 && 'text-destructive',
                    )}
                  >
                    {textoDeCentavos(conta.saldoAtualCentavos)}
                  </TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    {!conta.arquivada && (
                      <Button
                        nativeButton={false}
                        render={
                          <Link
                            to={`${ROTAS_FINANCEIRO.CONCILIACAO}?conta=${encodeURIComponent(conta.id)}`}
                          />
                        }
                        size="sm"
                        variant="ghost"
                      >
                        <FileCheck2 aria-hidden="true" />
                        Conciliar
                      </Button>
                    )}
                    <Button
                      onClick={() => setEditando(conta)}
                      size="sm"
                      type="button"
                      variant="ghost"
                    >
                      <Pencil aria-hidden="true" />
                      Editar
                    </Button>
                    <Button
                      disabled={arquivar.isPending}
                      onClick={() =>
                        arquivar.mutate({ contaId: conta.id, arquivada: !conta.arquivada })
                      }
                      size="sm"
                      type="button"
                      variant="ghost"
                    >
                      {conta.arquivada ? 'Reativar' : 'Arquivar'}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <section aria-labelledby="transferencias-titulo" className="mt-8 grid gap-3">
        <h2 className="text-base font-semibold" id="transferencias-titulo">
          Transferências
        </h2>
        <Transferencias nomeDaConta={nomeDaConta} />
      </section>

      <ContaDialog onOpenChange={setCriando} open={criando} />
      <ContaDialog
        conta={editando}
        onOpenChange={(aberto) => !aberto && setEditando(null)}
        open={Boolean(editando)}
      />
      <TransferenciaDialog contas={ativas} onOpenChange={setTransferindo} open={transferindo} />
    </>
  );
}
