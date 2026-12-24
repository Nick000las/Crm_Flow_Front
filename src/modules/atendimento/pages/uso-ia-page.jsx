/**
 * @file Página de acompanhamento de uso mensal de IA no módulo Atendimento (`/atendimento/uso-ia`),
 * com filtro por competência, resumo de teto/consumo e detalhamento por modelo.
 */
import { useId } from 'react';
import { Ban, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { BarraDeUso } from '@/components/barra-de-uso';
import { EmptyState } from '@/components/empty-state';
import { AsyncContent } from '@/components/loading-skeletons';
import { Linha } from '@/components/loading-skeletons-telas';
import { Presenca } from '@/components/motion/presenca';
import { TrocaDeConteudo } from '@/components/motion/troca-de-conteudo';
import { PageHeader } from '@/components/page-header';
import { TextoCortado } from '@/components/texto-cortado';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableColumnsHeader, TableRow } from '@/components/ui/table';
import { useRecarregarSessaoAoAbrir } from '@/hooks/use-recarregar-sessao';
import { textoDeCentavos } from '@/lib/dinheiro';
import { textoDoPercentual } from '@/lib/uso-da-cota';
import { cn } from '@/lib/utils';
import { isAccessError } from '@/services/api-error';

import { AbasDoTitulo } from '../components/abas-da-pagina';
import { CustosMensais } from '../components/custos-mensais';
import { useUsoIa } from '../hooks/use-uso-ia';
import { MODELO_MODELOS_DE_IA } from '../lib/modelos-de-tabela';
import {
  alertaDaBarra,
  linhasPorModelo,
  mesDaUrl,
  mostraBarra,
  motivoDoBloqueio,
  textoDoMes,
  textoDoTeto,
} from '../lib/uso-ia';
import { TEXTOS_USO_IA as T } from '../lib/uso-ia-textos';

function UsoIaSkeleton() {
  return (
    <div aria-busy="true" aria-label={T.carregando} className="grid gap-6" role="status">
      <Card className="overflow-hidden p-0" layout="plain">
        <div className="border-b border-border bg-surface/60 px-5 py-3">
          <Linha altura="h-4" className="w-32" />
        </div>
        <div className="grid divide-y divide-border sm:grid-cols-2 sm:divide-x sm:divide-y-0">
          <div className="grid content-start gap-1 p-5">
            <Linha altura="h-4" className="w-24" />
            <Linha altura="h-9" className="h-7 w-36" />
            <Linha altura="h-5" className="w-12" />
          </div>
          <div className="grid content-start gap-1 p-5">
            <Linha altura="h-4" className="w-24" />
            <Linha altura="h-8" className="h-6 w-28" />
          </div>
        </div>
        <div className="border-t border-border px-5 py-4">
          <Skeleton className="h-2.5 w-full rounded-full" />
        </div>
      </Card>
      {/* Os detalhes por modelo nascem recolhidos: só a linha do título. */}
      <Skeleton className="h-13.5 rounded-xl" />
    </div>
  );
}

function deslocarMes(mesIso, delta) {
  const match = /^(\d{4})-(\d{2})$/.exec(String(mesIso ?? ''));

  if (!match) {
    return null;
  }

  const data = new Date(Number(match[1]), Number(match[2]) - 1 + delta, 1);
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, '0');

  return `${ano}-${mes}`;
}

export default function UsoIaPage() {
  useRecarregarSessaoAoAbrir();

  const [searchParams, setSearchParams] = useSearchParams();
  const mes = mesDaUrl(searchParams.get('mes'));
  const { data, isPending, error } = useUsoIa(mes);
  const campoId = useId();
  const mesExibido = mes ?? data?.mes ?? '';

  function trocarMes(valor) {
    const valido = mesDaUrl(valor);

    if (!valido) {
      return;
    }

    setSearchParams(
      (atual) => {
        const proximo = new URLSearchParams(atual);

        proximo.set('mes', valido);

        return proximo;
      },
      { replace: true },
    );
  }

  function voltarAoMesAtual() {
    setSearchParams(
      (atual) => {
        const proximo = new URLSearchParams(atual);

        proximo.delete('mes');

        return proximo;
      },
      { replace: true },
    );
  }

  const semAcesso = Boolean(error) && isAccessError(error);

  const filtroMes = !semAcesso ? (
    <div className="flex flex-wrap items-center gap-1.5" data-tour="atendimento-ia-filter">
      <Label className="sr-only" htmlFor={campoId}>
        {T.rotuloMes}
      </Label>
      <Input
        className="w-52 tabular-nums"
        id={campoId}
        onChange={(event) => trocarMes(event.target.value)}
        size="sm"
        type="month"
        value={mesExibido}
      />
      {mesExibido && (
        <div className="flex items-center gap-1">
          <Button
            aria-label="Mês anterior"
            onClick={() => trocarMes(deslocarMes(mesExibido, -1))}
            size="icon-sm"
            title="Mês anterior"
            type="button"
            variant="outline"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
          </Button>
          <Presenca visivel={Boolean(mes)} deslocar={false}>
            <Button onClick={voltarAoMesAtual} size="sm" type="button" variant="outline">
              Mês atual
            </Button>
          </Presenca>
          <Button
            aria-label="Próximo mês"
            onClick={() => trocarMes(deslocarMes(mesExibido, 1))}
            size="icon-sm"
            title="Próximo mês"
            type="button"
            variant="outline"
          >
            <ChevronRight className="size-4" aria-hidden="true" />
          </Button>
        </div>
      )}
    </div>
  ) : null;

  return (
    <div className="mx-auto w-full max-w-painel">
      <PageHeader
        actions={filtroMes}
        description={T.subtitulo}
        eyebrow="Atendimento"
        title={T.titulo}
      />
      <AbasDoTitulo />

      <AsyncContent loading={isPending && !error} skeleton={<UsoIaSkeleton />}>
        <TrocaDeConteudo chave={data?.mes ?? ''}>
          {error ? (
            semAcesso ? (
              <AcessoIndisponivel error={error} />
            ) : (
              <div className="grid justify-items-start gap-3">
                <ApiErrorAlert className="w-full" error={error} />
                {error.status === 400 && (
                  <Button onClick={voltarAoMesAtual} type="button" variant="outline">
                    {T.voltarAoMesAtual}
                  </Button>
                )}
              </div>
            )
          ) : data ? (
            <ConteudoDoMes uso={data} />
          ) : null}
        </TrocaDeConteudo>
      </AsyncContent>

      {!semAcesso && (
        <div className="mt-6">
          <CustosMensais mesSelecionado={mesExibido} onEscolherMes={trocarMes} />
        </div>
      )}
    </div>
  );
}

function ConteudoDoMes({ uso }) {
  const bloqueio = motivoDoBloqueio(uso);
  const comBarra = mostraBarra(uso);
  const total = textoDeCentavos(uso.totalCentavos);
  const teto = textoDoTeto(uso);
  const percentual = textoDoPercentual(uso.percentual);
  const linhas = linhasPorModelo(uso);
  const alerta = alertaDaBarra(uso);

  return (
    <div className="grid gap-6">
      {bloqueio && (
        <div
          className={cn(
            'flex items-start gap-3 rounded-lg border p-3.5 text-sm',
            alerta === 'bloqueio'
              ? 'border-destructive/30 bg-destructive/10 text-destructive'
              : 'border-warning/35 bg-warning/10 text-warning-foreground dark:text-warning',
          )}
          role="status"
        >
          <Ban aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <p>{bloqueio}</p>
        </div>
      )}

      <Card
        aria-label={T.rotuloTotal}
        as="section"
        className="overflow-hidden p-0"
        data-tour="atendimento-ia-summary"
        layout="plain"
      >
        <div className="border-b border-border bg-surface/60 px-5 py-3">
          <p className="eyebrow">{textoDoMes(uso.mes)}</p>
        </div>
        <div className="grid divide-y divide-border sm:grid-cols-2 sm:divide-x sm:divide-y-0">
          <div className="grid content-start gap-1 p-5">
            <p className="text-xs font-medium text-muted-foreground">{T.rotuloTotal}</p>
            <p className="text-3xl font-semibold tracking-tight tabular-nums">{total}</p>
            {comBarra && <p className="text-sm text-muted-foreground tabular-nums">{percentual}</p>}
          </div>
          <div className="grid content-start gap-1 p-5">
            <p className="text-xs font-medium text-muted-foreground">{T.rotuloTeto}</p>
            <p className="text-2xl font-medium tracking-tight tabular-nums">{teto}</p>
          </div>
        </div>

        {comBarra && (
          <div className="border-t border-border px-5 py-4">
            <BarraDeUso
              alerta={alerta}
              ariaLabel={T.ariaBarra}
              ariaValueText={`${percentual} — ${total} de ${teto}`}
              aviso={T.aviso}
              percentual={uso.percentual}
            />
          </div>
        )}
      </Card>

      {/* Modelo e tokens não ajudam no dia a dia: ficam recolhidos. */}
      <Card
        as="details"
        className="overflow-hidden p-0"
        data-tour="atendimento-ia-models"
        layout="plain"
      >
        <summary className="cursor-pointer px-5 py-4 text-sm font-semibold">
          {T.detalhesTecnicos}
        </summary>
        {linhas.length === 0 ? (
          <EmptyState
            className="rounded-none border-0 bg-transparent px-5 py-10"
            description={T.vazioDescricao}
            icon={Sparkles}
            title={T.vazioTitulo}
          />
        ) : (
          <div className="theme-data-table overflow-x-auto border-t border-border">
            <Table aria-label={T.tituloPorModelo} modelo={MODELO_MODELOS_DE_IA}>
              <TableColumnsHeader modelo={MODELO_MODELOS_DE_IA} />
              <TableBody>
                {linhas.map((linha) => (
                  <TableRow key={linha.modelo}>
                    <TableCell className="font-mono text-xs">
                      <TextoCortado className="block truncate">{linha.modelo}</TextoCortado>
                    </TableCell>
                    <TableCell className="text-right text-xs tabular-nums">
                      {linha.chamadas}
                    </TableCell>
                    <TableCell className="text-right text-xs tabular-nums">
                      {linha.tokensEntrada}
                    </TableCell>
                    <TableCell className="text-right text-xs tabular-nums">
                      {linha.tokensSaida}
                    </TableCell>
                    <TableCell className="text-right text-xs tabular-nums">
                      {linha.tokensCache}
                    </TableCell>
                    <TableCell className="text-right text-xs font-medium tabular-nums">
                      {linha.total}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>
    </div>
  );
}
