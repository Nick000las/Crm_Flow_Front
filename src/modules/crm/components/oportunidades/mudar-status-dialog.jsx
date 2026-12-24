/**
 * @file É aqui que se ganha, perde e reabre: a categoria do status escolhido define o efeito no
 * back. Aberto enquanto houver `oportunidade`.
 */
import { useState } from 'react';

import { CampoForm } from '@/components/campo-form';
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
import { Input } from '@/components/ui/input';
import { focusFirstInvalidField } from '@/lib/form-validation';
import { toApiError } from '@/services/api';

import { MENSAGEM_SEM_PERMISSAO } from '../../constants';
import { useMudarStatusDaOportunidade } from '../../hooks/use-oportunidades';
import { podeEditarCampo } from '../../lib/form-lead';
import { opcoesDoSeletor } from '../../lib/opcoes';
import {
  acessoAosDados,
  campoDoMotivo,
  errosDoDialog,
  payloadDoStatus,
  pedeMotivo,
  pedeProbabilidadeNoStatus,
} from '../../lib/oportunidades';
import { statusDisponiveis, statusDoPipeline } from '../../lib/pipelines';
import {
  avisoDeProbabilidade,
  juntarAvisos,
  placeholderDoPadrao,
  validarProbabilidade,
} from '../../lib/probabilidade';
import { INPUT_CLASS } from '../campos-texto';
import { ErrosDoDialog } from './erros-do-dialog';

const CHAVES_DO_DIALOG = Object.freeze(['status', 'motivoPerda', 'probabilidadeFechamento']);
const AVISO_SALVO = 'Etapa alterada.';
const AVISO_CONFLITO = 'Etapa alterada, mas outra pessoa mexeu neste negócio antes. Confira.';

/** Montado só com o dialog aberto: cada abertura parte do status atual. */
function FormStatus({ oportunidade, pipelines, campos, leadId, onSalvo, statusInicial }) {
  const mudar = useMudarStatusDaOportunidade(leadId);
  const [status, setStatus] = useState(statusInicial ?? oportunidade.status ?? '');
  const [motivo, setMotivo] = useState(oportunidade.motivoPerda ?? '');
  // Vazia = a do status novo (o back apaga a própria e avisa).
  const [probabilidade, setProbabilidade] = useState('');
  const [erroProbabilidade, setErroProbabilidade] = useState(null);
  const pipeline = pipelines.find((item) => item.id === oportunidade.pipelineId);
  const escolhido = statusDoPipeline(pipelines, oportunidade.pipelineId, status);
  const categoria = escolhido?.category;
  const acessoProbabilidade = acessoAosDados(campos).probabilidadeFechamento;
  const comProbabilidade =
    acessoProbabilidade.visivel &&
    acessoProbabilidade.editavel &&
    pedeProbabilidadeNoStatus(categoria) &&
    status !== oportunidade.status;
  const campoMotivo = campoDoMotivo(campos);
  const comMotivo = pedeMotivo(categoria) && Boolean(campoMotivo);
  const motivoEditavel = Boolean(campoMotivo) && podeEditarCampo(campoMotivo);

  const { porCampo, outros } = errosDoDialog(
    mudar.error ? toApiError(mudar.error) : null,
    CHAVES_DO_DIALOG,
  );
  const semCampo =
    Boolean(mudar.error) && (Object.keys(porCampo).length === 0 || outros.length > 0);

  function alterar(setter, valor) {
    setter(valor);
    mudar.reset();
  }

  function handleSubmit(event) {
    event.preventDefault();

    const invalida = comProbabilidade ? validarProbabilidade(probabilidade) : null;

    setErroProbabilidade(invalida);

    if (invalida) {
      focusFirstInvalidField(event.currentTarget, ['oportunidade-status-probabilidade']);

      return;
    }

    mudar.mutate(
      {
        id: oportunidade.id,
        corpo: payloadDoStatus(
          oportunidade,
          {
            status,
            motivoPerda: motivoEditavel ? motivo : '',
            probabilidadeFechamento: comProbabilidade ? probabilidade : '',
          },
          categoria,
        ),
      },
      {
        onSuccess: ({ conflito, avisos, probabilidadeEfetiva }) =>
          onSalvo(
            juntarAvisos(
              conflito ? AVISO_CONFLITO : AVISO_SALVO,
              avisoDeProbabilidade(avisos, probabilidadeEfetiva),
            ),
          ),
      },
    );
  }

  return (
    <Form className="flex flex-col gap-4" noValidate onSubmit={handleSubmit}>
      <CampoForm erro={porCampo.status} id="oportunidade-status" label="Etapa" obrigatorio>
        {(controle) => (
          <SelectSimples
            {...controle}
            onChange={(valor) => alterar(setStatus, valor)}
            opcoes={statusDisponiveis(pipeline, oportunidade.status)}
            value={status}
          />
        )}
      </CampoForm>

      <Surge visivel={comMotivo}>
        {comMotivo && (
          <CampoForm
            erro={porCampo.motivoPerda}
            id="oportunidade-motivo"
            label={campoMotivo.label}
            motivoTravado={motivoEditavel ? null : MENSAGEM_SEM_PERMISSAO}
          >
            {(controle) => (
              <SelectSimples
                {...controle}
                onChange={(valor) => alterar(setMotivo, valor)}
                opcoes={opcoesDoSeletor(campoMotivo, motivo)}
                value={motivo}
                vazio="Nenhum"
              />
            )}
          </CampoForm>
        )}
      </Surge>

      <Surge visivel={comProbabilidade}>
        {comProbabilidade && (
          <CampoForm
            ajuda="Vazio volta à probabilidade da etapa nova."
            erro={erroProbabilidade ?? porCampo.probabilidadeFechamento}
            id="oportunidade-status-probabilidade"
            label="Probabilidade (%)"
          >
            {(controle) => (
              <Input
                {...controle}
                className={`${INPUT_CLASS} w-48 tabular-nums`}
                inputMode="numeric"
                onChange={(event) => {
                  setErroProbabilidade(null);
                  alterar(setProbabilidade, event.target.value);
                }}
                placeholder={placeholderDoPadrao(escolhido?.probabilidadePadrao)}
                value={probabilidade}
              />
            )}
          </CampoForm>
        )}
      </Surge>

      <ErrosDoDialog
        erro={mudar.error}
        id="oportunidade-status-erro"
        mostrar={semCampo}
        outros={outros}
        titulo="Não foi possível mudar a etapa"
      />

      <DialogFooter>
        <DialogClose render={<Button disabled={mudar.isPending} type="button" variant="outline" />}>
          Cancelar
        </DialogClose>
        <Button
          aria-busy={mudar.isPending}
          disabled={mudar.isPending || !status || status === oportunidade.status}
          type="submit"
          loading={mudar.isPending}
          loadingText="Salvando…"
        >
          {'Mudar etapa'}
        </Button>
      </DialogFooter>
    </Form>
  );
}

/**
 * É aqui que se ganha, perde e reabre: a categoria do status escolhido define
 * o efeito no back. Aberto enquanto houver `oportunidade`.
 *
 * @param {{
 *   oportunidade: import('../../api/oportunidades.api').Oportunidade | null,
 *   pipelines: import('../../api/pipelines.api').Pipeline[],
 *   campos: import('../../types').Campo[],
 *   leadId: string,
 *   onOpenChange: (open: boolean) => void,
 *   onSalvo: (aviso: string) => void,
 *   statusInicial?: string,
 * }} props `statusInicial`: a etapa já escolhida (o "Mover para…" do painel do negócio)
 */
export function MudarStatusDialog({
  oportunidade,
  pipelines,
  campos,
  leadId,
  onOpenChange,
  onSalvo,
  statusInicial,
}) {
  return (
    <Dialog onOpenChange={onOpenChange} open={Boolean(oportunidade)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Mudar etapa</DialogTitle>
          <DialogDescription>
            Ganho e perdido encerram a oportunidade; voltar a uma etapa aberta a reabre.
          </DialogDescription>
        </DialogHeader>
        {oportunidade && (
          <FormStatus
            campos={campos}
            key={oportunidade.id}
            leadId={leadId}
            onSalvo={(aviso) => {
              onOpenChange(false);
              onSalvo(aviso);
            }}
            oportunidade={oportunidade}
            pipelines={pipelines}
            statusInicial={statusInicial}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
