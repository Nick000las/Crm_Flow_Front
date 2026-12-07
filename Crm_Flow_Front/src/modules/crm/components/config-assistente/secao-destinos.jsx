/**
 * @file Configurações › Assistente: o pipeline e a etapa de destino da oportunidade por ação do
 * Assistente (S1-B08). Um cartão por ação; cada um salva e remove o próprio destino.
 */
import { useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { LoadingState } from '@/components/loading-state';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Form } from '@/components/ui/form';
import { Skeleton } from '@/components/ui/skeleton';
import { getFieldError } from '@/services/api';

import {
  useDestinosDoAssistente,
  useRemoverDestinoDoAssistente,
  useSalvarDestinoDoAssistente,
} from '../../hooks/use-assistente';
import { usePipelines } from '../../hooks/use-pipelines';
import { useRegistrarRascunhoConfig } from '../../hooks/use-rascunho-config';
import {
  etapasDoDestino,
  mudouDestino,
  payloadDoDestino,
  pipelinesDoDestino,
  textoDaCausa,
  TEXTOS_DESTINO,
  valoresDoDestino,
} from '../../lib/destino-assistente';
import { BarraSalvarConfig } from '../barra-salvar-config';
import { CampoForm } from '../campo-form';
import { SelectSimples } from '../select-simples';

/**
 * Um cartão: uma ação do bot. O formulário nasce do destino salvo e segue o cache: depois de
 * salvar, os valores já são os gravados; depois de remover, esvaziam aqui.
 */
function CartaoDestino({ item, pipelines, onAviso }) {
  const { acao, label, destino } = item;
  const idBase = `assistente-destino-${acao.replace(/[^a-z0-9]+/gi, '-')}`;
  const [valores, setValores] = useState(() => valoresDoDestino(destino));
  const [confirmandoRemocao, setConfirmandoRemocao] = useState(false);
  const salvar = useSalvarDestinoDoAssistente();
  const remover = useRemoverDestinoDoAssistente();
  const mudou = mudouDestino(valores, destino);
  const pipeline = pipelines.find((opcao) => opcao.id === valores.pipelineId);
  const opcoesPipeline = pipelinesDoDestino(pipelines, valores.pipelineId);
  const opcoesEtapa = etapasDoDestino(pipeline, valores.statusKey);
  const ocupado = salvar.isPending || remover.isPending;

  useRegistrarRascunhoConfig(mudou);

  const erroDe = (campo) => (salvar.error ? getFieldError(salvar.error, campo) : null);
  const erroSemCampo = salvar.error && !erroDe('pipelineId') && !erroDe('statusKey');

  function alterarPipeline(pipelineId) {
    setValores({ pipelineId, statusKey: '' });
    salvar.reset();
  }

  function alterarEtapa(statusKey) {
    setValores((atuais) => ({ ...atuais, statusKey }));
    salvar.reset();
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (!mudou || !valores.pipelineId || !valores.statusKey) {
      return;
    }

    salvar.mutate(
      { acao, corpo: payloadDoDestino(valores) },
      { onSuccess: () => onAviso(TEXTOS_DESTINO.SALVO) },
    );
  }

  function confirmarRemocao() {
    remover.mutate(acao, {
      onSuccess: () => {
        setValores({ pipelineId: '', statusKey: '' });
        setConfirmandoRemocao(false);
        onAviso(TEXTOS_DESTINO.REMOVIDO);
      },
    });
  }

  const selo = !destino ? (
    <Badge variant="outline" className="text-2xs text-muted-foreground">
      {TEXTOS_DESTINO.NAO_CONFIGURADO}
    </Badge>
  ) : destino.valido ? (
    <Badge variant="success" className="text-2xs">
      {TEXTOS_DESTINO.VALIDO}
    </Badge>
  ) : (
    <Badge variant="destructive" className="text-2xs">
      {TEXTOS_DESTINO.NAO_VALE}
    </Badge>
  );

  return (
    <Card
      aria-labelledby={`${idBase}-titulo`}
      className="grid gap-4 px-4 py-4"
      layout="plain"
      role="group"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h4 className="text-sm font-semibold" id={`${idBase}-titulo`}>
          {label}
        </h4>
        {selo}
      </div>

      {destino && !destino.valido && (
        <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {textoDaCausa(destino.causa)}
        </p>
      )}

      {!destino && <p className="text-sm text-muted-foreground">{TEXTOS_DESTINO.SEM_DESTINO}</p>}

      <Form className="grid gap-4" noValidate onSubmit={handleSubmit}>
        <div className="grid gap-4 sm:grid-cols-2">
          <CampoForm
            erro={erroDe('pipelineId')}
            id={`${idBase}-pipeline`}
            label={TEXTOS_DESTINO.PIPELINE}
            obrigatorio
          >
            {(controle) => (
              <SelectSimples
                {...controle}
                disabled={ocupado}
                onChange={alterarPipeline}
                opcoes={opcoesPipeline}
                placeholder="Escolha o pipeline"
                value={valores.pipelineId}
              />
            )}
          </CampoForm>

          <CampoForm
            erro={erroDe('statusKey')}
            id={`${idBase}-etapa`}
            label={TEXTOS_DESTINO.ETAPA}
            obrigatorio
          >
            {(controle) => (
              <SelectSimples
                {...controle}
                disabled={ocupado || !valores.pipelineId}
                onChange={alterarEtapa}
                opcoes={opcoesEtapa}
                placeholder="Escolha a etapa"
                value={valores.statusKey}
              />
            )}
          </CampoForm>
        </div>

        {erroSemCampo && (
          <ApiErrorAlert
            error={salvar.error}
            id={`${idBase}-erro`}
            title={TEXTOS_DESTINO.ERRO_SALVAR}
          />
        )}

        {remover.error && (
          <ApiErrorAlert
            error={remover.error}
            id={`${idBase}-erro-remover`}
            title={TEXTOS_DESTINO.ERRO_REMOVER}
          />
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          {destino ? (
            <Button
              disabled={ocupado}
              onClick={() => setConfirmandoRemocao(true)}
              type="button"
              variant="outline"
            >
              {TEXTOS_DESTINO.REMOVER}
            </Button>
          ) : (
            <span />
          )}

          <BarraSalvarConfig
            desabilitado={!valores.pipelineId || !valores.statusKey}
            mudou={mudou}
            onDescartar={() => {
              setValores(valoresDoDestino(destino));
              salvar.reset();
            }}
            rotuloSalvar={TEXTOS_DESTINO.SALVAR}
            salvando={salvar.isPending}
          />
        </div>
      </Form>

      <AlertDialog onOpenChange={setConfirmandoRemocao} open={confirmandoRemocao}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{TEXTOS_DESTINO.CONFIRMAR_REMOCAO_TITULO}</AlertDialogTitle>
            <AlertDialogDescription>
              {label}. {TEXTOS_DESTINO.CONFIRMAR_REMOCAO_TEXTO}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={remover.isPending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              aria-busy={remover.isPending}
              disabled={remover.isPending}
              onClick={confirmarRemocao}
              variant="destructive"
            >
              {TEXTOS_DESTINO.CONFIRMAR_REMOCAO_ACAO}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}

/**
 * Destino da oportunidade por ação do Assistente (S1-B08). Só DONO/MASTER com `crm.assistente`
 * (a seção pai já confere). Só pipeline ativo e visível ao operador; só etapa aberta e ativa.
 *
 * @param {{ onAviso: (texto: string) => void }} props
 */
export function SecaoDestinos({ onAviso }) {
  const destinosQuery = useDestinosDoAssistente();
  const pipelinesQuery = usePipelines();

  if (destinosQuery.error) {
    return <ApiErrorAlert error={destinosQuery.error} id="assistente-destinos-erro" />;
  }

  if (pipelinesQuery.error) {
    return <ApiErrorAlert error={pipelinesQuery.error} id="assistente-pipelines-erro" />;
  }

  if (destinosQuery.isPending || pipelinesQuery.isPending) {
    return (
      <div className="grid gap-2" aria-busy="true">
        <LoadingState label="Carregando destinos da oportunidade…" />
        <Skeleton className="h-40" />
      </div>
    );
  }

  const { acoes } = destinosQuery.data;
  const pipelines = pipelinesQuery.data ?? [];

  return (
    <section aria-labelledby="assistente-destinos" className="grid gap-2">
      <h3 className="text-sm font-semibold" id="assistente-destinos">
        {TEXTOS_DESTINO.PIPELINE} e etapa da oportunidade
      </h3>
      <p className="max-w-2xl text-sm text-muted-foreground">{TEXTOS_DESTINO.INTRO}</p>

      <div className="grid gap-3">
        {acoes.map((item) => (
          <CartaoDestino item={item} key={item.acao} onAviso={onAviso} pipelines={pipelines} />
        ))}
      </div>
    </section>
  );
}
