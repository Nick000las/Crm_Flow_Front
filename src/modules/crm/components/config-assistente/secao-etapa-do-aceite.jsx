/**
 * @file Configurações › Assistente: "Quando o cliente aceita o orçamento" (S2-D04). Por funil, a
 * etapa para onde o negócio vai quando o cliente aceita o orçamento pela conversa (ou "Não mover o
 * card"). Só o DONO altera; salva a lista inteira com a versão lida e avisa se outra pessoa salvou
 * antes (409).
 */
import { useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { CampoForm } from '@/components/campo-form';
import { LoadingState } from '@/components/loading-state';
import { Surge } from '@/components/motion/surge';
import { SelectSimples } from '@/components/select-simples';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';
import { ROLES } from '@/lib/roles';
import { ApiError } from '@/services/api-error';

import { CRM_FEATURES } from '../../constants';
import { useEtapaDoAceite, useSalvarEtapaDoAceite } from '../../hooks/use-assistente';
import { usePipelines } from '../../hooks/use-pipelines';
import { useParteDoSalvar } from '../../hooks/use-salvar-junto';
import {
  corpoDoAceite,
  funisDoAceite,
  mudouAceite,
  NAO_MOVER,
  opcoesDaEtapaDoAceite,
  TEXTOS_ETAPA_DO_ACEITE as T,
  valoresDoAceite,
} from '../../lib/etapa-do-aceite';

const HTTP_CONFLITO = 409;

/**
 * O formulário, montado com a configuração e os funis já carregados.
 *
 * @param {{
 *   config: import('../../api/assistente.api').ConfiguracaoDaEtapaDoAceite,
 *   pipelines: import('../../api/pipelines.api').Pipeline[],
 *   onRecarregar: () => void,
 * }} props
 */
function FormEtapaDoAceite({ config, pipelines, onRecarregar }) {
  const [valores, setValores] = useState(() => valoresDoAceite(config.valor, pipelines));
  const salvar = useSalvarEtapaDoAceite();
  const funis = funisDoAceite(pipelines, valores);
  const mudou = mudouAceite(valores, config.valor, pipelines);
  const conflito = salvar.error instanceof ApiError && salvar.error.status === HTTP_CONFLITO;

  function alterar(pipelineId, etapa) {
    setValores((atuais) => ({ ...atuais, [pipelineId]: etapa }));
    salvar.reset();
  }

  async function enviar() {
    try {
      await salvar.mutateAsync({
        valor: corpoDoAceite(valores, pipelines),
        versaoAtual: config.versao,
      });

      return true;
    } catch {
      // O conflito e o erro aparecem aqui mesmo (`salvar.error`).
      return false;
    }
  }

  useParteDoSalvar({
    mudou,
    salvar: enviar,
    descartar: () => {
      setValores(valoresDoAceite(config.valor, pipelines));
      salvar.reset();
    },
  });

  if (funis.length === 0) {
    return <p className="text-sm text-muted-foreground">{T.SEM_FUNIL}</p>;
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {funis.map((pipeline) => {
          const id = `assistente-aceite-${pipeline.id}`;
          const valor = valores[pipeline.id] ?? NAO_MOVER;

          return (
            <CampoForm id={id} key={pipeline.id} label={pipeline.nome}>
              {(controle) => (
                <SelectSimples
                  {...controle}
                  disabled={salvar.isPending}
                  onChange={(etapa) => alterar(pipeline.id, etapa)}
                  opcoes={opcoesDaEtapaDoAceite(pipeline, valor)}
                  value={valor}
                />
              )}
            </CampoForm>
          );
        })}
      </div>

      <Surge visivel={conflito}>
        <Alert className="flex flex-wrap items-center justify-between gap-3" variant="warning">
          <span>{T.CONFLITO}</span>
          <Button onClick={onRecarregar} size="sm" type="button" variant="outline">
            {T.RECARREGAR}
          </Button>
        </Alert>
      </Surge>
      <Surge visivel={!conflito && Boolean(salvar.error)}>
        <ApiErrorAlert error={salvar.error} id="assistente-aceite-erro" title={T.ERRO_SALVAR} />
      </Surge>
    </div>
  );
}

/**
 * "Quando o cliente aceita o orçamento" (S2-D04). Aparece com `crm.orcamentos`; o MASTER vê o
 * aviso (a configuração da empresa é do dono).
 */
export function SecaoEtapaDoAceite() {
  const { user } = useAuth();
  const configQuery = useEtapaDoAceite();
  const pipelinesQuery = usePipelines();
  const [esperou] = useState(configQuery.isPending || pipelinesQuery.isPending);

  if (!podeVer({ feature: CRM_FEATURES.ORCAMENTOS }, user)) {
    return null;
  }

  const ehDono = user?.role === ROLES.DONO;
  let conteudo;

  if (!ehDono) {
    conteudo = <p className="text-sm text-muted-foreground">{T.SO_DONO}</p>;
  } else if (configQuery.error || pipelinesQuery.error) {
    conteudo = (
      <ApiErrorAlert
        error={configQuery.error ?? pipelinesQuery.error}
        id="assistente-aceite-carregar-erro"
      />
    );
  } else if (configQuery.isPending || pipelinesQuery.isPending) {
    conteudo = (
      <div aria-busy="true" className="grid gap-2">
        <LoadingState somenteLeitor label={T.CARREGANDO} />
        <Skeleton className="h-24" />
      </div>
    );
  } else {
    conteudo = (
      <div className={esperou ? 'flow-aparece' : undefined}>
        <FormEtapaDoAceite
          config={configQuery.data}
          key={`${configQuery.data.versao}`}
          onRecarregar={() => configQuery.refetch()}
          pipelines={pipelinesQuery.data ?? []}
        />
      </div>
    );
  }

  return (
    <section aria-labelledby="assistente-etapa-do-aceite" className="grid gap-2">
      <h3 className="text-sm font-semibold" id="assistente-etapa-do-aceite">
        {T.TITULO}
      </h3>
      <p className="max-w-2xl text-sm text-muted-foreground">{T.INTRO}</p>
      <p className="max-w-2xl text-xs text-muted-foreground">{T.AJUDA}</p>

      <Card className="grid gap-4 px-4 py-4" layout="plain">
        {conteudo}
      </Card>
    </section>
  );
}
