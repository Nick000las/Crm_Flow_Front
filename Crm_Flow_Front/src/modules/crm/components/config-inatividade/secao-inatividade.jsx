/**
 * @file Configurações › Inatividade (`crm.inatividade`): resumo somente leitura dos dias sem
 * interação por etapa, de um funil por vez (`?pipeline=`), e o link "Editar no funil". Desde a
 * S2-010 dias e probabilidade se editam só no editor de funil; aqui ninguém grava nada.
 */
import { useSearchParams } from 'react-router-dom';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { LoadingState } from '@/components/loading-state';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { isAccessError } from '@/services/api';

import { useInatividade } from '../../hooks/use-inatividade';
import { usePipelines } from '../../hooks/use-pipelines';
import {
  contagemDoResumo,
  erroDoPipeline,
  pipelineDaConsulta,
  pipelinesDoSeletor,
  resumoDaInatividade,
} from '../../lib/inatividade';
import { TEXTOS_INATIVIDADE } from '../../lib/inatividade-textos';
import { LinkEditarNoFunil } from '../link-editar-no-funil';
import { OpcaoBadge } from '../opcao-badge';
import { SelectSimples } from '../select-simples';

const PARAM_PIPELINE = 'pipeline';

function Carregando() {
  return (
    <div className="grid gap-2" aria-busy="true">
      <LoadingState label="Carregando etapas…" />
      {Array.from({ length: 5 }, (_, indice) => (
        <Skeleton className="h-12" key={indice} />
      ))}
    </div>
  );
}

/** Uma etapa: nome e "Esfria após N dias", "Não esfria" ou "Etapa final não esfria". */
function LinhaDoResumo({ linha }) {
  return (
    <li
      className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3 last:border-b-0"
      data-esfria={linha.esfria}
    >
      <OpcaoBadge opcao={linha} />
      <span
        className={
          linha.esfria ? 'text-sm tabular-nums' : 'text-sm text-muted-foreground tabular-nums'
        }
      >
        {linha.texto}
      </span>
    </li>
  );
}

function ResumoDoFunil({ lista, pipeline }) {
  const resumo = resumoDaInatividade(lista);
  const { abertas, esfriam } = contagemDoResumo(resumo);

  return (
    <section aria-labelledby="inatividade-resumo-titulo" className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="grid gap-0.5">
          <h3 className="text-sm font-semibold" id="inatividade-resumo-titulo">
            {pipeline ? `Etapas de ${pipeline.nome}` : 'Etapas do funil'}
          </h3>
          <p className="text-xs text-muted-foreground tabular-nums">
            {abertas === 1
              ? `${esfriam} de 1 etapa aberta esfria`
              : `${esfriam} de ${abertas} etapas abertas esfriam`}
          </p>
        </div>
        <LinkEditarNoFunil nomeDoFunil={pipeline?.nome} pipelineId={pipeline?.id} />
      </div>

      <Card layout="plain" className="overflow-hidden">
        <ul aria-label="Dias sem interação por etapa">
          {resumo.map((linha) => (
            <LinhaDoResumo key={linha.id} linha={linha} />
          ))}
        </ul>
      </Card>
    </section>
  );
}

function ConteudoInatividade({ pipeline, opcoesPipeline, escolherPipeline }) {
  const pipelineId = pipeline?.id ?? null;
  const inatividadeQuery = useInatividade(pipelineId);

  if (isAccessError(inatividadeQuery.error)) {
    return <AcessoIndisponivel error={inatividadeQuery.error} />;
  }

  const seletor = opcoesPipeline.length >= 2 && (
    <div className="grid max-w-xs gap-1.5">
      <Label htmlFor="inatividade-pipeline">{TEXTOS_INATIVIDADE.rotuloPipeline}</Label>
      <SelectSimples
        aria-describedby="inatividade-pipeline-ajuda"
        id="inatividade-pipeline"
        onChange={escolherPipeline}
        opcoes={opcoesPipeline}
        value={pipelineId ?? ''}
      />
      <p className="text-xs text-muted-foreground" id="inatividade-pipeline-ajuda">
        {TEXTOS_INATIVIDADE.ajudaPipeline}
      </p>
    </div>
  );

  if (erroDoPipeline(inatividadeQuery.error)) {
    return (
      <div className="grid gap-4">
        {seletor}
        <div
          className="grid max-w-2xl gap-3 rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm text-foreground"
          role="alert"
        >
          <p>{TEXTOS_INATIVIDADE.pipelineNaoEncontrado}</p>
          <div>
            <Button onClick={() => escolherPipeline('')} type="button" variant="outline">
              {TEXTOS_INATIVIDADE.voltarAoPadrao}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (inatividadeQuery.error) {
    return <ApiErrorAlert error={inatividadeQuery.error} id="inatividade-carregar-erro" />;
  }

  if (inatividadeQuery.isPending) {
    return <Carregando />;
  }

  return (
    <div className="grid gap-4">
      <div className="grid max-w-2xl gap-1 text-sm text-muted-foreground">
        <p>{TEXTOS_INATIVIDADE.resumo}</p>
        <p>{TEXTOS_INATIVIDADE.ondeEditar}</p>
      </div>

      {seletor}

      <ResumoDoFunil lista={inatividadeQuery.data} pipeline={pipeline} />
    </div>
  );
}

/**
 * Configurações › Inatividade (`crm.inatividade`): resumo dos dias por etapa de um funil por vez
 * (`?pipeline=`), somente leitura, com o link para o editor do funil. Todos os papéis leem.
 */
export function SecaoInatividade() {
  const [searchParams, setSearchParams] = useSearchParams();
  const pipelinesQuery = usePipelines();
  const pipeline = pipelineDaConsulta(pipelinesQuery.data, searchParams.get(PARAM_PIPELINE));
  const opcoesPipeline = pipelinesDoSeletor(pipelinesQuery.data);

  function escolherPipeline(id) {
    if ((id || null) === (pipeline?.id ?? null)) {
      return;
    }

    setSearchParams(
      (atuais) => {
        const proximos = new URLSearchParams(atuais);

        if (id) {
          proximos.set(PARAM_PIPELINE, id);
        } else {
          proximos.delete(PARAM_PIPELINE);
        }

        return proximos;
      },
      { replace: true },
    );
  }

  // Sem esperar os funis, buscaria o padrão e depois o escolhido.
  if (pipelinesQuery.isPending) {
    return <Carregando />;
  }

  return (
    <ConteudoInatividade
      escolherPipeline={escolherPipeline}
      key={pipeline?.id ?? ''}
      opcoesPipeline={opcoesPipeline}
      pipeline={pipeline}
    />
  );
}
