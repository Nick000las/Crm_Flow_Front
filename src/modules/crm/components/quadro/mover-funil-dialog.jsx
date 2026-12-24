/**
 * @file Diálogo curto "Mover para outro funil" do card (S2-015): funil de destino entre os que o
 * usuário vê, etapa de destino e, se ela for perdida, o motivo. Já abre com o destino comum
 * marcado (`destinoSugerido`), para o caminho caber em 3 cliques.
 */
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { CampoForm } from '@/components/campo-form';
import { FieldError } from '@/components/field-error';
import { AlturaNaTroca } from '@/components/motion/altura-na-troca';
import { Surge } from '@/components/motion/surge';
import { SelectSimples } from '@/components/select-simples';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Form } from '@/components/ui/form';
import { cn } from '@/lib/utils';
import { toApiError } from '@/services/api';

import { MENSAGEM_SEM_PERMISSAO } from '../../constants';
import { useCampos } from '../../hooks/use-campos';
import { usePipelines } from '../../hooks/use-pipelines';
import { useMoverParaOutroFunil } from '../../hooks/use-quadro';
import { podeEditarCampo } from '../../lib/form-lead';
import { opcoesDoSeletor } from '../../lib/opcoes';
import { campoDoMotivo, errosDoDialog, pedeMotivo } from '../../lib/oportunidades';
import {
  corpoDoMoverFunil,
  destinoSugerido,
  etapaInicialDoFunil,
  funisDeDestino,
} from '../../lib/quadro';
import { ErrosDoDialog } from '../oportunidades/erros-do-dialog';

const CHAVES_DO_DIALOG = Object.freeze(['pipelineId', 'status', 'motivoPerda']);
const ESCOLHA =
  'rounded-lg border bg-card text-left text-sm transition-colors outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/35';

/** Botão de escolha única (`role="radio"`), como os cartões de modelo do "Novo funil". */
function Opcao({ escolhida, onEscolher, children, className }) {
  return (
    <button
      aria-checked={escolhida}
      className={cn(
        ESCOLHA,
        escolhida ? 'border-primary ring-1 ring-primary' : 'border-border',
        className,
      )}
      onClick={onEscolher}
      role="radio"
      type="button"
    >
      {children}
    </button>
  );
}

/** Montado só com o diálogo aberto: cada abertura parte do destino sugerido. */
function FormMoverFunil({ card, colunaRef, quadroRef, pipelines, campos, onMovido }) {
  const mover = useMoverParaOutroFunil(quadroRef);
  const atual = pipelines.find((pipeline) => pipeline.id === quadroRef);
  const funis = funisDeDestino(pipelines, quadroRef);
  const [escolha, setEscolha] = useState(() => ({
    ...(destinoSugerido(funis, atual?.tipo) ?? { pipelineId: '', status: '' }),
    motivoPerda: '',
  }));
  const funil = funis.find((item) => item.id === escolha.pipelineId);
  const etapa = funil?.etapas.find((item) => item.key === escolha.status) ?? null;
  const campoMotivo = campoDoMotivo(campos);
  const comMotivo = pedeMotivo(etapa?.category) && Boolean(campoMotivo);
  const motivoEditavel = Boolean(campoMotivo) && podeEditarCampo(campoMotivo);
  const { porCampo, outros } = errosDoDialog(
    mover.error ? toApiError(mover.error) : null,
    CHAVES_DO_DIALOG,
  );
  const semCampo =
    Boolean(mover.error) && (Object.keys(porCampo).length === 0 || outros.length > 0);

  function alterar(proximo) {
    setEscolha((anterior) => ({ ...anterior, ...proximo }));
    mover.reset();
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!funil || !etapa) {
      return;
    }

    try {
      await mover.mutateAsync({
        card,
        colunaRef,
        corpo: corpoDoMoverFunil(
          { ...escolha, motivoPerda: motivoEditavel ? escolha.motivoPerda : '' },
          etapa,
          card.atualizadoEm,
        ),
      });
    } catch {
      // O erro fica em `mover.error` e aparece no diálogo.
      return;
    }

    onMovido(`Negócio movido para ${funil.nome} › ${etapa.label}.`);
  }

  if (funis.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Não há outro funil ativo que você possa ver. Peça a quem administra os funis.
      </p>
    );
  }

  return (
    <Form className="flex flex-col gap-4" noValidate onSubmit={handleSubmit}>
      <div className="grid gap-2">
        <span className="text-sm font-medium" id="mover-funil-funis-rotulo">
          Funil
        </span>
        <div
          aria-labelledby="mover-funil-funis-rotulo"
          className="grid gap-2 sm:grid-cols-2"
          role="radiogroup"
        >
          {funis.map((item) => (
            <Opcao
              className="px-3 py-2.5 font-medium text-foreground"
              escolhida={item.id === escolha.pipelineId}
              key={item.id}
              onEscolher={() =>
                alterar({ pipelineId: item.id, status: etapaInicialDoFunil(item)?.key ?? '' })
              }
            >
              {item.nome}
            </Opcao>
          ))}
        </div>
      </div>

      <Surge visivel={Boolean(funil)}>
        {funil && (
          <AlturaNaTroca chave={funil.id}>
            <div className="flow-entra flex flex-col gap-2" key={funil.id}>
              <span className="text-sm font-medium" id="mover-funil-etapas-rotulo">
                Etapa
              </span>
              <div
                aria-labelledby="mover-funil-etapas-rotulo"
                className="flex flex-wrap gap-2"
                role="radiogroup"
              >
                {funil.etapas.map((item) => (
                  <Opcao
                    className="inline-flex items-center gap-2 px-2.5 py-1.5 text-foreground"
                    escolhida={item.key === escolha.status}
                    key={item.key}
                    onEscolher={() => alterar({ status: item.key })}
                  >
                    <span
                      aria-hidden="true"
                      className="size-2.5 shrink-0 rounded-full bg-muted-foreground"
                      style={item.color ? { backgroundColor: item.color } : undefined}
                    />
                    {item.label}
                  </Opcao>
                ))}
              </div>
              <Surge gap={2} visivel={Boolean(porCampo.status)}>
                <FieldError className="text-sm" message={porCampo.status} />
              </Surge>
            </div>
          </AlturaNaTroca>
        )}
      </Surge>

      <Surge visivel={comMotivo}>
        {comMotivo && (
          <CampoForm
            erro={porCampo.motivoPerda}
            id="mover-funil-motivo"
            label={campoMotivo.label}
            motivoTravado={motivoEditavel ? null : MENSAGEM_SEM_PERMISSAO}
          >
            {(controle) => (
              <SelectSimples
                {...controle}
                onChange={(valor) => alterar({ motivoPerda: valor })}
                opcoes={opcoesDoSeletor(campoMotivo, escolha.motivoPerda)}
                value={escolha.motivoPerda}
                vazio="Nenhum"
              />
            )}
          </CampoForm>
        )}
      </Surge>

      <Surge visivel={Boolean(porCampo.pipelineId)}>
        <FieldError className="text-sm" message={porCampo.pipelineId} />
      </Surge>

      <ErrosDoDialog
        erro={mover.error}
        id="mover-funil-erro"
        mostrar={semCampo}
        outros={outros}
        titulo="Não foi possível mover o negócio"
      />

      <DialogFooter>
        <DialogClose render={<Button disabled={mover.isPending} type="button" variant="outline" />}>
          Cancelar
        </DialogClose>
        <Button
          aria-busy={mover.isPending}
          disabled={mover.isPending || !funil || !etapa}
          loading={mover.isPending}
          loadingText="Movendo…"
          type="submit"
        >
          Mover
        </Button>
      </DialogFooter>
    </Form>
  );
}

/**
 * Diálogo "Mover para outro funil" de um card. O aviso de sucesso vai para o quadro pelo
 * `state.aviso` da rota: o card sai da coluna logo depois, e o diálogo com ele.
 *
 * @param {{
 *   aberto: boolean,
 *   card: import('../../api/quadro.api').CardQuadro,
 *   colunaRef: string,
 *   quadroRef: string,
 *   onOpenChange: (aberto: boolean) => void,
 *   aoMover?: () => void,
 * }} props `aoMover`: o painel do negócio (S2-013) recarrega quando o negócio muda de funil
 */
export function MoverFunilDialog({ aberto, card, colunaRef, quadroRef, onOpenChange, aoMover }) {
  const pipelinesQuery = usePipelines({ enabled: aberto });
  const camposQuery = useCampos();
  const navigate = useNavigate();
  const { pathname, search, state } = useLocation();

  return (
    <Dialog onOpenChange={onOpenChange} open={aberto}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Mover para outro funil</DialogTitle>
          <DialogDescription>
            {`"${card.titulo ?? 'Negócio'}" sai deste funil e entra no escolhido, com o histórico.`}
          </DialogDescription>
        </DialogHeader>
        {/* Um só contêiner: a janela cresce junto quando os funis chegam. */}
        <AlturaNaTroca
          chave={pipelinesQuery.data ? 'pronto' : pipelinesQuery.error ? 'erro' : 'carregando'}
          sangra
        >
          {aberto && pipelinesQuery.data && (
            <FormMoverFunil
              campos={camposQuery.data ?? []}
              card={card}
              colunaRef={colunaRef}
              onMovido={(aviso) => {
                onOpenChange(false);
                aoMover?.();
                navigate({ pathname, search }, { replace: true, state: { ...state, aviso } });
              }}
              pipelines={pipelinesQuery.data}
              quadroRef={quadroRef}
            />
          )}
          {aberto && pipelinesQuery.error && (
            <ApiErrorAlert error={pipelinesQuery.error} id="mover-funil-carregar-erro" />
          )}
          {aberto && pipelinesQuery.isPending && (
            <p aria-busy="true" className="text-sm text-muted-foreground">
              Carregando funis…
            </p>
          )}
        </AlturaNaTroca>
      </DialogContent>
    </Dialog>
  );
}
