/**
 * @file A tela de métricas das assinaturas (M9.7), a mesma no módulo e no painel do MASTER. Só leitura:
 * cada página busca na sua rota e entrega a consulta pronta.
 */
import { ChartColumn, History, RefreshCw, TriangleAlert } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { EmptyState } from '@/components/empty-state';
import { AsyncContent, CardGridSkeleton, TableSkeleton } from '@/components/loading-skeletons';
import { PageHeader } from '@/components/page-header';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { formatarDia } from '@/modules/financeiro/lib/financeiro';

import { textoDasEmpresasSemAssinatura, textoDoHistorico } from '../../lib/metricas';
import { NumerosDoMes } from './numeros-do-mes';
import {
  AtrasoDeHoje,
  ReceitaMesAMes,
  ReceitaPorPlano,
  VencimentosPorMes,
} from './secoes-das-metricas';

const CARTOES = 7;

function Metricas({ metricas }) {
  const { meses, atraso, empresasSemAssinatura } = metricas;
  const semAssinatura = textoDasEmpresasSemAssinatura(empresasSemAssinatura);
  const historico = textoDoHistorico(metricas);

  return (
    <>
      {semAssinatura && (
        <Alert icon={TriangleAlert} variant="warning">
          {semAssinatura}
        </Alert>
      )}
      {historico && <Alert icon={History}>{historico}</Alert>}
      <NumerosDoMes meses={meses} />
      <ReceitaMesAMes meses={meses} />
      <div className="grid gap-8 lg:grid-cols-2">
        <ReceitaPorPlano mes={meses[meses.length - 1]} />
        <AtrasoDeHoje atraso={atraso} />
      </div>
      <VencimentosPorMes meses={meses} />
    </>
  );
}

function Carregando() {
  return (
    <div className="grid gap-6">
      <CardGridSkeleton
        cards={CARTOES}
        columnsClass="sm:grid-cols-2 xl:grid-cols-4"
        label="Carregando métricas…"
      />
      <TableSkeleton label="Carregando meses…" rows={4} />
    </div>
  );
}

/**
 * @param {{ consulta: { dados: any, erro: unknown, carregando: boolean, atualizando: boolean,
 *   recarregar: () => void }, eyebrow?: string, desligado?: boolean }} props
 *   `desligado`: o módulo não está ligado na plataforma (o 404 do painel do MASTER)
 */
export function PainelDeMetricas({ consulta, eyebrow, desligado = false }) {
  const { dados, erro, carregando, atualizando, recarregar } = consulta;

  return (
    <>
      <PageHeader
        actions={
          <Button
            disabled={carregando || atualizando}
            loading={atualizando}
            loadingText="Atualizando…"
            onClick={recarregar}
            size="sm"
            type="button"
            variant="outline"
          >
            <RefreshCw aria-hidden="true" />
            Atualizar
          </Button>
        }
        description={`Receita, clientes e inadimplência das assinaturas${dados && !desligado ? `, até ${formatarDia(dados.hoje)}` : ''}.`}
        eyebrow={eyebrow}
        title="Métricas"
      />
      <AsyncContent loading={carregando} skeleton={<Carregando />}>
        {desligado ? (
          <EmptyState
            description="As métricas aparecem quando ele estiver ligado na plataforma."
            icon={ChartColumn}
            title="Módulo de assinaturas desligado"
          />
        ) : (
          <div aria-busy={atualizando} className="grid min-w-0 gap-8">
            <ApiErrorAlert
              error={erro}
              title={
                dados
                  ? 'Não foi possível atualizar as métricas'
                  : 'Não foi possível carregar as métricas'
              }
            />
            {dados && <Metricas metricas={dados} />}
          </div>
        )}
      </AsyncContent>
    </>
  );
}
