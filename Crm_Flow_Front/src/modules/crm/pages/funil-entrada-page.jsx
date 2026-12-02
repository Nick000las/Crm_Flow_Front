/**
 * @file Redirecionamento direto de CRM › Funil (`/crm/funil`) para o pipeline comercial padrão
 * da empresa, evitando a passagem intermediária pela galeria mista do Kanban.
 */
import { Navigate } from 'react-router-dom';

import { BoardSkeleton } from '@/components/loading-skeletons';

import { usePipelines } from '../hooks/use-pipelines';
import { pipelinesAtivos } from '../lib/pipelines';
import { ROTAS_CRM } from '../rotas';

export default function FunilEntradaPage() {
  const pipelinesQuery = usePipelines();

  if (pipelinesQuery.isPending) {
    return <BoardSkeleton label="Abrindo funil comercial…" />;
  }

  const ativos = pipelinesAtivos(pipelinesQuery.data ?? []);
  const principal = ativos.find((item) => item.padrao) ?? ativos[0] ?? null;

  if (principal?.id) {
    return <Navigate replace to={ROTAS_CRM.quadro(principal.id)} />;
  }

  return <Navigate replace to="/kanban" />;
}
