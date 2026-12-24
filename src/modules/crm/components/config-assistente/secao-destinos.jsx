/**
 * @file Configurações › Assistente: o pipeline e a etapa de destino da oportunidade por ação do
 * Assistente (S1-B08). Um cartão por ação; quem salva é a barra da tela.
 */
import { useState } from 'react';
import { CircleAlert } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { CampoForm } from '@/components/campo-form';
import { LoadingState } from '@/components/loading-state';
import { Surge } from '@/components/motion/surge';
import { TrocaDeConteudo } from '@/components/motion/troca-de-conteudo';
import { SelectSimples } from '@/components/select-simples';
import { Alert } from '@/components/ui/alert';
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
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { getFieldError } from '@/services/api';

import {
  useDestinosDoAssistente,
  useRemoverDestinoDoAssistente,
  useSalvarDestinoDoAssistente,
} from '../../hooks/use-assistente';
import { usePipelines } from '../../hooks/use-pipelines';
import { useParteDoSalvar } from '../../hooks/use-salvar-junto';
import {
  etapasDoDestino,
  mudouDestino,
  payloadDoDestino,
  pipelinesDoDestino,
  textoDaCausa,
  TEXTOS_DESTINO,
  valoresDoDestino,
} from '../../lib/destino-assistente';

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

  async function enviar() {
    try {
      await salvar.mutateAsync({ acao, corpo: payloadDoDestino(valores) });

      return true;
    } catch {
      // A mensagem aparece no campo ou no alerta do cartão (`salvar.error`).
      return false;
    }
  }

  useParteDoSalvar({
    mudou,
    pronto: Boolean(valores.pipelineId && valores.statusKey),
    salvar: enviar,
    descartar: () => {
      setValores(valoresDoDestino(destino));
      salvar.reset();
    },
  });

  function confirmarRemocao() {
    remover.mutate(acao, {
      onSuccess: () => {
        setValores({ pipelineId: '', statusKey: '' });
        setConfirmandoRemocao(false);
        onAviso(TEXTOS_DESTINO.REMOVIDO);
      },
    });
  }

  const textoDoSelo = String(destino?.valido);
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
      className="flex flex-col gap-4 px-4 py-4"
      layout="plain"
      role="group"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h4 className="text-sm font-semibold" id={`${idBase}-titulo`}>
          {label}
        </h4>
        <TrocaDeConteudo chave={textoDoSelo} deslocar={false}>
          {selo}
        </TrocaDeConteudo>
      </div>

      <Surge visivel={Boolean(destino && !destino.valido)}>
        <Alert icon={CircleAlert} variant="destructive">
          {destino && !destino.valido && textoDaCausa(destino.causa)}
        </Alert>
      </Surge>

      <Surge visivel={!destino}>
        <p className="text-sm text-muted-foreground">{TEXTOS_DESTINO.SEM_DESTINO}</p>
      </Surge>

      <div className="flex flex-col gap-4">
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
                placeholder="Escolha o funil"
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

        <Surge gap={4} visivel={Boolean(erroSemCampo)}>
          <ApiErrorAlert
            error={salvar.error}
            id={`${idBase}-erro`}
            title={TEXTOS_DESTINO.ERRO_SALVAR}
          />
        </Surge>

        <Surge gap={4} visivel={Boolean(remover.error)}>
          <ApiErrorAlert
            error={remover.error}
            id={`${idBase}-erro-remover`}
            title={TEXTOS_DESTINO.ERRO_REMOVER}
          />
        </Surge>

        <Surge visivel={Boolean(destino)}>
          <Button
            disabled={ocupado}
            onClick={() => setConfirmandoRemocao(true)}
            size="sm"
            type="button"
            variant="outline"
          >
            {TEXTOS_DESTINO.REMOVER}
          </Button>
        </Surge>
      </div>

      <AlertDialog onOpenChange={setConfirmandoRemocao} open={confirmandoRemocao}>
        <AlertDialogContent className="flex flex-col">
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
  const [esperou] = useState(destinosQuery.isPending || pipelinesQuery.isPending);

  if (destinosQuery.error) {
    return <ApiErrorAlert error={destinosQuery.error} id="assistente-destinos-erro" />;
  }

  if (pipelinesQuery.error) {
    return <ApiErrorAlert error={pipelinesQuery.error} id="assistente-pipelines-erro" />;
  }

  if (destinosQuery.isPending || pipelinesQuery.isPending) {
    return (
      <div className="grid gap-2" aria-busy="true">
        <LoadingState somenteLeitor label="Carregando destinos do negócio…" />
        <Skeleton className="h-40" />
      </div>
    );
  }

  const { acoes } = destinosQuery.data;
  const pipelines = pipelinesQuery.data ?? [];

  return (
    <section
      aria-labelledby="assistente-destinos"
      className={cn('grid gap-2', esperou && 'flow-aparece')}
    >
      <h3 className="text-sm font-semibold" id="assistente-destinos">
        {TEXTOS_DESTINO.PIPELINE} e etapa do negócio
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
