/**
 * @file Tela de armazenamento de arquivos da área master (`/admin/armazenamento`), somente
 * leitura, exibindo uso agregado frente à cota da plataforma e consumo por empresa.
 */
import { CircleAlert, RefreshCw, TriangleAlert } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { AsyncContent, TableSkeleton } from '@/components/loading-skeletons';
import { LoadingState } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAdminAuth } from '@/hooks/use-admin-auth';
import { cn } from '@/lib/utils';

import { ArmazenamentoTable } from '../components/armazenamento-table';
import { useArmazenamento } from '../hooks/use-armazenamento';
import { larguraDaBarra, nivelDoUso, textoDoPercentual, textoDoUso } from '../lib/armazenamento';
import { TEXTOS_ARMAZENAMENTO as T } from '../lib/armazenamento-textos';

const ERRO_ID = 'admin-armazenamento-error';

const SELO_POR_NIVEL = Object.freeze({
  normal: { variant: 'secondary', label: 'Dentro da cota' },
  aviso: { variant: 'warning', label: 'Atenção' },
  cheio: { variant: 'destructive', label: 'Cota esgotada' },
});

const BARRA_POR_NIVEL = Object.freeze({
  normal: 'bg-primary',
  aviso: 'bg-warning',
  cheio: 'bg-destructive',
});

function ArmazenamentoSkeleton() {
  return (
    <div aria-busy="true" className="grid gap-6" role="status">
      <span className="sr-only">{T.carregando}</span>
      <Card layout="plain" className="grid gap-4 p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="grid gap-2">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-9 w-28" />
            <Skeleton className="h-4 w-44" />
          </div>
          <Skeleton className="h-5 w-24 rounded-full" />
        </div>
        <Skeleton className="h-2.5 w-full rounded-full" />
        <Skeleton className="h-3.5 w-80 max-w-full" />
      </Card>
      <TableSkeleton columns={3} label={T.carregando} rows={5} />
    </div>
  );
}

export default function ArmazenamentoPage() {
  const { authApi } = useAdminAuth();
  const { resumo, carregando, atualizando, erro, recarregar } = useArmazenamento(authApi);

  const acaoAtualizar = (
    <Button
      disabled={carregando || atualizando}
      loading={atualizando}
      loadingText="Atualizando…"
      onClick={recarregar}
      size="sm"
      type="button"
      variant="outline"
    >
      <RefreshCw aria-hidden="true" className="size-3.5" />
      Atualizar
    </Button>
  );

  return (
    <>
      <PageHeader actions={acaoAtualizar} description={T.subtitulo} title={T.titulo} />

      <AsyncContent loading={carregando} skeleton={<ArmazenamentoSkeleton />}>
        {erro && !resumo ? (
          <ApiErrorAlert error={erro} id={ERRO_ID} />
        ) : resumo ? (
          <div aria-busy={atualizando} className="grid gap-6">
            {erro && <ApiErrorAlert error={erro} id={ERRO_ID} />}
            {atualizando && <LoadingState inline label="Atualizando armazenamento…" />}
            <ResumoDeUso resumo={resumo} />
            <div data-tour="admin-storage-table">
              <ArmazenamentoTable porTenant={resumo.porTenant} />
            </div>
          </div>
        ) : null}
      </AsyncContent>
    </>
  );
}

function ResumoDeUso({ resumo }) {
  const nivel = nivelDoUso(resumo.percentual);
  const selo = SELO_POR_NIVEL[nivel];
  const percentual = textoDoPercentual(resumo.percentual);
  const uso = textoDoUso(resumo);
  const largura = larguraDaBarra(resumo.percentual);

  return (
    <Card
      aria-label={T.rotuloUso}
      as="section"
      className="grid gap-4 p-5"
      data-tour="admin-storage-summary"
      layout="plain"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid gap-1">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            {T.rotuloUso}
          </p>
          <p className="text-3xl font-semibold tracking-tight tabular-nums">{percentual}</p>
          <p className="text-sm text-muted-foreground tabular-nums">{uso}</p>
        </div>

        <Badge variant={selo.variant}>{selo.label}</Badge>
      </div>

      <div
        aria-label={T.ariaBarra}
        aria-valuemax={100}
        aria-valuemin={0}
        aria-valuenow={largura}
        aria-valuetext={`${percentual} — ${uso}`}
        className="h-2.5 w-full overflow-hidden rounded-full bg-muted"
        role="progressbar"
      >
        <div
          className={cn(
            'h-full rounded-full transition-[width] duration-200',
            BARRA_POR_NIVEL[nivel],
          )}
          style={{ width: `${largura}%` }}
        />
      </div>

      {nivel === 'aviso' && (
        <div
          className="flex items-start gap-3 rounded-lg border border-warning/30 bg-warning/10 p-3 text-sm text-warning-foreground dark:text-warning"
          role="status"
        >
          <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <p className="font-medium">{T.aviso}</p>
        </div>
      )}
      {nivel === 'cheio' && (
        <div
          className="flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
          role="alert"
        >
          <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <p className="font-medium">{T.alertaCheio}</p>
        </div>
      )}

      <p className="text-xs text-muted-foreground">{T.ajudaSomenteLeitura}</p>
    </Card>
  );
}
