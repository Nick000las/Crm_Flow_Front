/**
 * @file CRM › Negócios (S2-012): o quadro comercial e a lista de oportunidades na mesma tela,
 * com a alternância Quadro | Lista, o seletor de funil e o lápis do editor no topo. A visão
 * (`?visao=`) e o funil (`?pipeline=`) moram na URL; sem funil, abre o principal. A ficha da pessoa
 * abre por cima, em rota filha (`/crm/negocios/leads/:leadId`), nas duas visões. O socket do
 * quadro vem do `KanbanLayout`, pai desta rota.
 */
import { useEffect, useState } from 'react';
import { KanbanSquare } from 'lucide-react';
import { Link, Outlet, useSearchParams } from 'react-router-dom';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { EmptyState } from '@/components/empty-state';
import { NegociosSkeleton } from '@/components/loading-skeletons-telas';
import { buttonVariants } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { recordRecentDestination } from '@/lib/recent-destinations';
import { cn } from '@/lib/utils';

import { CabecalhoNegocios } from '../components/negocios/cabecalho-negocios';
import { ListaNegocios } from '../components/negocios/lista-negocios';
import { useEsperou } from '../hooks/use-esperou';
import { usePipelines } from '../hooks/use-pipelines';
import { lerFunil, lerVisao, VISOES } from '../lib/negocios-url';
import { pipelinePrincipal } from '../lib/pipelines';
import { ROTAS_CRM } from '../rotas';
import QuadroPage from './quadro-page';

const PIPELINES_VAZIOS = [];

export default function NegociosPage() {
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const pipelinesQuery = usePipelines();
  const pipelines = pipelinesQuery.data ?? PIPELINES_VAZIOS;
  const visao = lerVisao(searchParams);
  const funilId = lerFunil(searchParams) ?? pipelinePrincipal(pipelines)?.id ?? null;
  const pipeline = pipelines.find((item) => item.id === funilId);
  // O que substitui o esqueleto, outra visão ou outro funil entra esmaecendo; o que já estava pronto
  // ao abrir a tela fica com a transição de tela.
  const esperou = useEsperou(pipelinesQuery.isPending);
  const chave = funilId ? `${visao}:${funilId}` : null;
  const [chaveInicial, setChaveInicial] = useState(chave);

  if (chave && !chaveInicial) {
    setChaveInicial(chave);
  }

  const trocou = useEsperou(Boolean(chaveInicial && chave !== chaveInicial));
  const entrar = esperou || trocou;

  useEffect(() => {
    if (pipeline?.id && pipeline?.nome && user) {
      const scopeKey = `${user.tenantId ?? 'global'}:${user.id ?? user.email ?? ''}`;

      recordRecentDestination(scopeKey, {
        id: `pipeline:${pipeline.id}`,
        path: ROTAS_CRM.quadro(pipeline.id),
        label: pipeline.nome,
        kind: 'pipeline',
      });
    }
  }, [pipeline?.id, pipeline?.nome, user]);

  if (pipelinesQuery.isPending) {
    return <NegociosSkeleton label="Abrindo negócios…" />;
  }

  if (pipelinesQuery.error) {
    return <ApiErrorAlert error={pipelinesQuery.error} id="negocios-funis-erro" />;
  }

  if (!funilId) {
    return (
      <EmptyState
        description="Crie um funil em Configurações para acompanhar os negócios."
        icon={KanbanSquare}
        title="Nenhum funil disponível"
      >
        <Link className={buttonVariants({ variant: 'outline' })} to={ROTAS_CRM.CONFIGURACOES}>
          Abrir Configurações
        </Link>
      </EmptyState>
    );
  }

  return (
    <div
      className={cn(
        'flex min-h-0 flex-1 flex-col gap-4',
        visao === VISOES.LISTA && 'mx-auto w-full max-w-tabela',
      )}
    >
      <CabecalhoNegocios
        funilId={funilId}
        pipeline={pipeline}
        pipelines={pipelines}
        visao={visao}
      />
      {visao === VISOES.LISTA ? (
        <ListaNegocios entrar={entrar} funilId={funilId} />
      ) : (
        <QuadroPage entrar={entrar} quadroRef={funilId} />
      )}
      <Outlet context={{ baseDoLead: ROTAS_CRM.NEGOCIOS }} />
    </div>
  );
}
