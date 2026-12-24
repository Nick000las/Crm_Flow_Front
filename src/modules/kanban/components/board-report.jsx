/**
 * @file Renderiza board report, na área de Kanban, expondo os estados e eventos necessários à
 * interface.
 */
import { useEffect, useState } from 'react';
import { BarChart3, RefreshCw, X } from 'lucide-react';

import { AsyncContent, MetricsSkeleton } from '@/components/loading-skeletons';
import { TrocaDeConteudo } from '@/components/motion/troca-de-conteudo';
import { StatCard } from '@/components/stat-card';
import { TextoCortado } from '@/components/texto-cortado';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableColumnsHeader, TableRow } from '@/components/ui/table';
import { Surge } from '@/modules/crm/components/surge';

import { EditorDialog } from './editor-dialog';

const metrica = (id, rotulo, largura, ajuda) => ({
  id,
  rotulo,
  largura,
  ajuda,
  alinhar: 'direita',
});

/** @type {import('@/lib/colunas-da-tabela').ModeloDaTabela} */
const MODELO_DO_FLUXO = {
  linha: 'sm:[&>tbody>tr]:h-11',
  cartoes: { ate: 'sm', juntos: true, altura: 'h-34' },
  colunas: [
    { id: 'coluna', rotulo: 'Coluna', largura: 11 },
    metrica(
      'total',
      'Total que passou',
      8.75,
      'Total de cards que já passaram por esta coluna desde o início do quadro',
    ),
    metrica(
      'media',
      'Tempo médio na coluna (h)',
      12.4,
      'Tempo médio que um card leva antes de sair desta coluna',
    ),
    metrica('abertos', 'Em aberto agora', 8.65),
    metrica(
      'parado',
      'Tempo parado atual (h)',
      11.1,
      'Há quantas horas, em média, os cards abertos estão parados nesta coluna',
    ),
  ],
};

const CELULA_DA_METRICA = 'text-right tabular-nums max-sm:text-left max-sm:whitespace-normal';

/** No celular o cabeçalho some: cada número diz o que é. */
function Rotulo({ children }) {
  return <span className="block text-xs text-muted-foreground sm:hidden">{children}</span>;
}

export function BoardReport({ board, authApi, onClose }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    let active = true;

    Promise.all([
      authApi.get(`/kanban/boards/${board.id}/relatorio`),
      authApi.get(`/kanban/boards/${board.id}/metricas`),
    ])
      .then((data) => {
        if (active) {
          setRows({ stages: data[0], metrics: data[1], leitura: retry });
          setError('');
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message);
        }
      })
      .finally(() => {
        if (active) {
          setRefreshing(false);
        }
      });

    return () => {
      active = false;
    };
  }, [authApi, board.id, retry]);

  return (
    <EditorDialog onClose={onClose} className="kb-card-editor max-w-4xl">
      <header className="flex shrink-0 items-start justify-between gap-4 border-b border-border bg-card px-6 py-4">
        <div className="flex min-w-0 items-start gap-3">
          <span
            className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-muted-foreground"
            aria-hidden="true"
          >
            <BarChart3 className="size-4" />
          </span>
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="kb-editor-title"
                className="text-base font-semibold tracking-tight text-foreground"
              >
                Métricas de fluxo
              </h2>
              {board?.nome && (
                <span className="inline-flex items-center rounded-md bg-muted px-2 py-0.5 text-2xs font-medium text-muted-foreground">
                  {board.nome}
                </span>
              )}
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Média de permanência por passagem desde o início do histórico. A coluna atual conta
              até agora.
            </p>
          </div>
        </div>

        <Button type="button" variant="ghost" size="icon-sm" aria-label="Fechar" onClick={onClose}>
          <X className="size-4" />
        </Button>
      </header>

      <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
        <Surge className="space-y-2.5" gap={5} primeiro visivel={Boolean(error)}>
          <Alert variant="destructive" role="alert">
            {error}
          </Alert>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setRefreshing(true);
              setRetry((value) => value + 1);
            }}
          >
            <RefreshCw className="size-3.5" aria-hidden="true" />
            Tentar novamente
          </Button>
        </Surge>

        <AsyncContent
          loading={!rows && !error}
          skeleton={<MetricsSkeleton label="Calculando relatório…" modelo={MODELO_DO_FLUXO} />}
        >
          {rows && (
            <TrocaDeConteudo chave={rows.leitura} className="space-y-5" deslocar={false}>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard label="Cards abertos" value={rows.metrics.abertos ?? 0} />
                <StatCard label="Bloqueados" value={rows.metrics.bloqueados ?? 0} />
                <StatCard label="Concluídos (30 dias)" value={rows.metrics.concluidos30Dias ?? 0} />
                <StatCard
                  label="Tempo médio até conclusão"
                  value={`${Number(rows.metrics.tempoMedioConclusaoHoras ?? 0).toLocaleString(
                    'pt-BR',
                    {
                      maximumFractionDigits: 1,
                    },
                  )} h`}
                />
              </div>

              <p className="text-xs leading-relaxed text-muted-foreground">
                O tempo até conclusão considera a primeira conclusão registrada dos cards atualmente
                concluídos, incluindo arquivados e excluindo modelos.
              </p>

              {rows.stages.length > 0 ? (
                <div className="overflow-hidden rounded-xl border border-border bg-card">
                  <Table
                    className="max-sm:block [&>tbody]:max-sm:block [&>thead]:max-sm:hidden"
                    modelo={MODELO_DO_FLUXO}
                  >
                    <TableColumnsHeader
                      modelo={MODELO_DO_FLUXO}
                      propsDoTitulo={({ ajuda }) => ({ title: ajuda })}
                    />
                    <TableBody>
                      {rows.stages.map((row) => {
                        const stage = rows.metrics.etapas?.find((item) => item.id === row.id);

                        return (
                          <TableRow
                            className="max-sm:grid max-sm:grid-cols-2 max-sm:gap-1 max-sm:py-2"
                            key={row.id}
                          >
                            <TableCell className="font-medium text-foreground max-sm:col-span-2 max-sm:whitespace-normal">
                              <TextoCortado className="block sm:truncate">{row.nome}</TextoCortado>
                            </TableCell>
                            <TableCell className={CELULA_DA_METRICA}>
                              <Rotulo>Total que passou</Rotulo>
                              {row.cards}
                            </TableCell>
                            <TableCell className={CELULA_DA_METRICA}>
                              <Rotulo>Tempo médio na coluna (h)</Rotulo>
                              {Number(row.horas).toLocaleString('pt-BR', {
                                maximumFractionDigits: 1,
                              })}
                            </TableCell>
                            <TableCell className={CELULA_DA_METRICA}>
                              <Rotulo>Em aberto agora</Rotulo>
                              {stage?.abertos ?? 0}
                              {stage?.wipLimit ? ` / ${stage.wipLimit}` : ''}
                            </TableCell>
                            <TableCell className={CELULA_DA_METRICA}>
                              <Rotulo>Tempo parado atual (h)</Rotulo>
                              {Number(stage?.idadeMediaHoras ?? 0).toLocaleString('pt-BR', {
                                maximumFractionDigits: 1,
                              })}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-border bg-muted/20 px-6 py-8 text-center text-xs text-muted-foreground">
                  Ainda não há colunas para analisar neste quadro.
                </div>
              )}
            </TrocaDeConteudo>
          )}
        </AsyncContent>
      </div>

      <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-border bg-surface/80 px-6 py-3.5">
        <Button
          type="button"
          variant="outline"
          size="sm"
          loading={refreshing}
          loadingText="Atualizando…"
          onClick={() => {
            setRefreshing(true);
            setRetry((value) => value + 1);
          }}
        >
          <RefreshCw className="size-3.5" aria-hidden="true" />
          Atualizar métricas
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onClose}>
          Fechar
        </Button>
      </footer>
    </EditorDialog>
  );
}
