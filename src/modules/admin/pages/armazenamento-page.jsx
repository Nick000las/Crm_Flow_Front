/**
 * @file Tela de armazenamento de arquivos da área master (`/admin/armazenamento`), somente
 * leitura, exibindo uso agregado frente à cota da plataforma e consumo por empresa.
 */
import { RefreshCw } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { BarraDeUso } from '@/components/barra-de-uso';
import { AsyncContent, TableSkeleton } from '@/components/loading-skeletons';
import { Linha } from '@/components/loading-skeletons-telas';
import { LoadingState } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAdminAuth } from '@/hooks/use-admin-auth';
import { Surge } from '@/modules/crm/components/surge';

import { ArmazenamentoTable } from '../components/armazenamento-table';
import { useArmazenamento } from '../hooks/use-armazenamento';
import { nivelDoUso, textoDoPercentual, textoDoUso } from '../lib/armazenamento';
import { TEXTOS_ARMAZENAMENTO as T } from '../lib/armazenamento-textos';
import { MODELO_ARMAZENAMENTO } from '../lib/modelos-de-tabela';

const ERRO_ID = 'admin-armazenamento-error';

const SELO_POR_NIVEL = Object.freeze({
  normal: { variant: 'secondary', label: 'Dentro da cota' },
  aviso: { variant: 'warning', label: 'Atenção' },
  cheio: { variant: 'destructive', label: 'Cota esgotada' },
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
        <Linha altura="h-7.5 sm:h-3.5" className="w-80 max-w-full" />
      </Card>
      <TableSkeleton label={T.carregando} modelo={MODELO_ARMAZENAMENTO} rows={5} />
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
    <div className="mx-auto w-full max-w-tabela">
      <PageHeader actions={acaoAtualizar} description={T.subtitulo} title={T.titulo} />

      <AsyncContent loading={carregando} skeleton={<ArmazenamentoSkeleton />}>
        {erro && !resumo ? (
          <ApiErrorAlert error={erro} id={ERRO_ID} />
        ) : resumo ? (
          <div aria-busy={atualizando} className="grid grid-cols-1 gap-6">
            <Surge gap={5} primeiro visivel={Boolean(erro)}>
              <ApiErrorAlert error={erro} id={ERRO_ID} />
            </Surge>
            {atualizando && <LoadingState somenteLeitor label="Atualizando armazenamento…" />}
            <ResumoDeUso resumo={resumo} />
            <div data-tour="admin-storage-table">
              <ArmazenamentoTable porTenant={resumo.porTenant} />
            </div>
          </div>
        ) : null}
      </AsyncContent>
    </div>
  );
}

function ResumoDeUso({ resumo }) {
  const nivel = nivelDoUso(resumo.percentual);
  const selo = SELO_POR_NIVEL[nivel];
  const percentual = textoDoPercentual(resumo.percentual);
  const uso = textoDoUso(resumo);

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
          <p className="meta-label text-muted-foreground">{T.rotuloUso}</p>
          <p className="text-3xl font-semibold tracking-tight tabular-nums">{percentual}</p>
          <p className="text-sm text-muted-foreground tabular-nums">{uso}</p>
        </div>

        <Badge variant={selo.variant}>{selo.label}</Badge>
      </div>

      <BarraDeUso
        alerta={T.alertaCheio}
        ariaLabel={T.ariaBarra}
        ariaValueText={`${percentual} — ${uso}`}
        aviso={T.aviso}
        percentual={resumo.percentual}
      />

      <p className="text-xs text-muted-foreground">{T.ajudaSomenteLeitura}</p>
    </Card>
  );
}
