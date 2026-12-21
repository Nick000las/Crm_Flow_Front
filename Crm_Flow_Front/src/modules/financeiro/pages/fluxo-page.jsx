/**
 * @file Fluxo de caixa (M7.1): realizado (baixas, pela data) e previsto (saldo em aberto, pelo
 * vencimento) por período, com saldo realizado e projetado. Sem datas, o back usa o mês atual no
 * fuso da conta. Com uma conta escolhida, entram as transferências e some o previsto.
 */
import { useState } from 'react';
import { AlertTriangle, TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { EmptyState } from '@/components/empty-state';
import { TableSkeleton } from '@/components/loading-skeletons';
import { PageHeader } from '@/components/page-header';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { textoDeCentavos } from '@/lib/dinheiro';
import { getFieldError, toApiError } from '@/services/api-error';

import { CampoDeData, CampoDeSelect } from '../components/campos';
import { GraficoFluxo } from '../components/grafico-fluxo';
import { useContas, useFluxo } from '../hooks/use-financeiro';
import {
  AGRUPAMENTOS,
  formatarDia,
  linhasDoFluxo,
  queryDoFluxo,
  ROTAS_FINANCEIRO,
} from '../lib/financeiro';
import { opcoesDe } from '../lib/formulario';

function LinhaDeAtrasados({ natureza, rotulo, parte }) {
  if (parte.quantidade === 0) {
    return null;
  }

  return (
    <li className="flex flex-wrap items-center justify-between gap-2">
      <span>
        {rotulo}: <strong className="tabular-nums">{textoDeCentavos(parte.centavos)}</strong> em{' '}
        {parte.quantidade} {parte.quantidade === 1 ? 'lançamento' : 'lançamentos'}
      </span>
      <Link
        className="font-medium underline underline-offset-2"
        to={`${ROTAS_FINANCEIRO.LANCAMENTOS}?aba=${natureza}&status=atrasado`}
      >
        Ver atrasados
      </Link>
    </li>
  );
}

/** Fora do gráfico: o que já venceu e segue em aberto hoje (nulo com uma conta escolhida). */
function CartaoDeAtrasados({ atrasados }) {
  return (
    <aside
      aria-label="Lançamentos em atraso"
      className="rounded-xl border border-warning/40 bg-warning/15 p-4 text-sm"
    >
      <h2 className="mb-2 flex items-center gap-2 font-semibold">
        <AlertTriangle aria-hidden="true" className="size-4" />
        Em atraso hoje
      </h2>
      <ul className="grid gap-1.5">
        <LinhaDeAtrasados natureza="receber" parte={atrasados.receber} rotulo="A receber" />
        <LinhaDeAtrasados natureza="pagar" parte={atrasados.pagar} rotulo="A pagar" />
      </ul>
    </aside>
  );
}

const Valor = ({ centavos }) => (
  <TableCell className="text-right tabular-nums">
    {centavos === null ? '—' : textoDeCentavos(centavos)}
  </TableCell>
);

export default function FluxoPage() {
  const [filtros, setFiltros] = useState({ de: '', ate: '', agrupar: 'dia', contaId: '' });
  const contasQuery = useContas();
  const fluxo = useFluxo(queryDoFluxo(filtros));
  const erroDaApi = fluxo.error ? toApiError(fluxo.error) : null;
  const { linhas, comPrevisto, saldoInicialCentavos, atrasados } = linhasDoFluxo(fluxo.data);
  const comConta = Boolean(fluxo.data?.contaId);
  const alterar = (parcial) => setFiltros((atuais) => ({ ...atuais, ...parcial }));
  const erroDe = erroDaApi ? getFieldError(erroDaApi, 'de') : null;
  const erroAte = erroDaApi ? getFieldError(erroDaApi, 'ate') : null;

  return (
    <>
      <PageHeader
        description="O que entrou e saiu, e o que ainda vai entrar e sair, com o saldo ao longo do período."
        eyebrow="Financeiro"
        title="Fluxo de caixa"
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <CampoDeData
          ajuda="Em branco: o mês atual."
          erro={erroDe}
          id="fluxo-de"
          onChange={(de) => alterar({ de })}
          rotulo="De"
          value={filtros.de}
        />
        <CampoDeData
          ajuda="Até 731 dias de período."
          erro={erroAte}
          id="fluxo-ate"
          onChange={(ate) => alterar({ ate })}
          rotulo="Até"
          value={filtros.ate}
        />
        <CampoDeSelect
          id="fluxo-agrupar"
          onChange={(agrupar) => agrupar && alterar({ agrupar })}
          opcoes={opcoesDe(AGRUPAMENTOS)}
          rotulo="Agrupar por"
          value={filtros.agrupar}
        />
        <CampoDeSelect
          id="fluxo-conta"
          onChange={(contaId) => alterar({ contaId })}
          opcoes={(contasQuery.data ?? []).map((conta) => ({
            valor: conta.id,
            rotulo: conta.nome,
          }))}
          rotulo="Conta"
          vazio="Todas as contas"
          value={filtros.contaId}
        />
      </div>

      {fluxo.isPending ? (
        <TableSkeleton columns={6} label="Carregando fluxo…" rows={5} />
      ) : erroDaApi && !fluxo.data ? (
        !erroDe &&
        !erroAte && <ApiErrorAlert error={erroDaApi} title="Não foi possível carregar o fluxo" />
      ) : linhas.length === 0 ? (
        <EmptyState icon={TrendingUp} title="Sem dados no período" />
      ) : (
        <div aria-busy={fluxo.isFetching} className="grid gap-5">
          <p className="text-sm text-muted-foreground">
            {formatarDia(fluxo.data.de)} a {formatarDia(fluxo.data.ate)} · saldo no início:{' '}
            <span className="font-semibold text-foreground tabular-nums">
              {textoDeCentavos(saldoInicialCentavos)}
            </span>
          </p>

          {atrasados && <CartaoDeAtrasados atrasados={atrasados} />}

          <div className="rounded-xl border border-border bg-card p-4">
            <GraficoFluxo comPrevisto={comPrevisto} linhas={linhas} />
          </div>

          <div className="theme-data-table overflow-x-auto rounded-xl border border-border">
            <Table aria-label="Fluxo de caixa por período">
              <TableHeader>
                <TableRow>
                  <TableHead scope="col">Período</TableHead>
                  <TableHead className="text-right" scope="col">
                    Entradas
                  </TableHead>
                  <TableHead className="text-right" scope="col">
                    Saídas
                  </TableHead>
                  {comConta && (
                    <>
                      <TableHead className="text-right" scope="col">
                        Transf. recebidas
                      </TableHead>
                      <TableHead className="text-right" scope="col">
                        Transf. enviadas
                      </TableHead>
                    </>
                  )}
                  {comPrevisto && (
                    <>
                      <TableHead className="text-right" scope="col">
                        A entrar
                      </TableHead>
                      <TableHead className="text-right" scope="col">
                        A sair
                      </TableHead>
                    </>
                  )}
                  <TableHead className="text-right" scope="col">
                    Saldo realizado
                  </TableHead>
                  {comPrevisto && (
                    <TableHead className="text-right" scope="col">
                      Saldo projetado
                    </TableHead>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {linhas.map((linha) => (
                  <TableRow key={linha.inicio}>
                    <TableCell className="whitespace-nowrap">{linha.rotulo}</TableCell>
                    <Valor centavos={linha.entradas} />
                    <Valor centavos={linha.saidas} />
                    {comConta && (
                      <>
                        <Valor centavos={linha.transferenciasEntrada} />
                        <Valor centavos={linha.transferenciasSaida} />
                      </>
                    )}
                    {comPrevisto && (
                      <>
                        <Valor centavos={linha.previstoEntradas} />
                        <Valor centavos={linha.previstoSaidas} />
                      </>
                    )}
                    <Valor centavos={linha.saldoRealizado} />
                    {comPrevisto && <Valor centavos={linha.saldoProjetado} />}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <p className="text-xs text-muted-foreground">
            Entradas e saídas somam valor + juros das baixas. Os atrasados ficam fora dos períodos
            (veja o aviso acima do gráfico). Transferências entre contas não contam como receita nem
            despesa.
          </p>
        </div>
      )}
    </>
  );
}
