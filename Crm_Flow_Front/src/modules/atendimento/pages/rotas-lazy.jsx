/**
 * @file Entradas lazy das telas novas do Atendimento (Conversas, Mensagens aprovadas e Configurações). Cada
 * uma carrega a própria tela sob demanda, com esqueleto enquanto isso.
 */
import { lazy, Suspense } from 'react';

import { FormSkeleton, MetricsSkeleton, TableSkeleton } from '@/components/loading-skeletons';

const InboxPage = lazy(() => import('./inbox-page'));
const TemplatesPage = lazy(() => import('./templates-page'));
const FluxoDaRotinaPage = lazy(() => import('./fluxo-da-rotina-page'));
const MetricasPage = lazy(() => import('./metricas-page'));
const ConfiguracoesAtendimentoPage = lazy(() => import('./configuracoes-atendimento-page'));

export function InboxRoute() {
  return (
    <Suspense fallback={<TableSkeleton columns={3} label="Carregando conversas…" rows={3} />}>
      <InboxPage />
    </Suspense>
  );
}

export function TemplatesRoute() {
  return (
    <Suspense fallback={<TableSkeleton columns={3} label="Carregando mensagens…" rows={3} />}>
      <TemplatesPage />
    </Suspense>
  );
}

export function ConfiguracoesAtendimentoRoute() {
  return (
    <Suspense fallback={<FormSkeleton fields={3} label="Carregando configurações…" />}>
      <ConfiguracoesAtendimentoPage />
    </Suspense>
  );
}

export function FluxoDaRotinaRoute() {
  return (
    <Suspense fallback={<FormSkeleton fields={3} label="Carregando o fluxo…" />}>
      <FluxoDaRotinaPage />
    </Suspense>
  );
}

export function MetricasRoute() {
  return (
    <Suspense fallback={<MetricsSkeleton label="Carregando os números…" rows={3} stats={4} />}>
      <MetricasPage />
    </Suspense>
  );
}
