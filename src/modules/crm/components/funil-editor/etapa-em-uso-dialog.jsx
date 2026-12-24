/**
 * @file Desativar etapa em uso (`usos > 0`). Como em "Excluir opção", a mensagem diz o que acontece
 * e a saída é desativar em vez de apagar; aqui a saída é mover os negócios para outra etapa do
 * mesmo funil e só então desativar. Negócios arquivados e na lixeira não entram na contagem nem
 * são movidos: o aviso diz quantos ainda dependem da etapa.
 */
import { useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { CampoForm } from '@/components/campo-form';
import { FieldError } from '@/components/field-error';
import { Recolhivel } from '@/components/motion/recolhivel';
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

import { TIPOS_LISTA } from '../../constants';
import { useAtualizarOpcao, useListas } from '../../hooks/use-listas';
import { useMoverNegocios } from '../../hooks/use-pipelines';
import {
  corpoDoMoverNegocios,
  destinoPedeMotivo,
  destinosDoMover,
  podeConcluirDesativacao,
  resumoDoMover,
  textosDeUso,
} from '../../lib/etapas-funil';

/** Resultado do mover em lote: movidos, ignorados e cada falha com o motivo. */
function ResultadoDoMover({ resposta }) {
  const resumo = resumoDoMover(resposta);

  return (
    <div
      aria-live="polite"
      className="grid gap-1 rounded-xl border border-border p-3 text-sm"
      role="status"
    >
      <p className="font-medium">{resumo.movidos}</p>
      {resumo.ignorados && <p className="text-muted-foreground">{resumo.ignorados}</p>}
      {resumo.falhas.length > 0 && (
        <>
          <p className="text-destructive">
            {resumo.falhas.length === 1
              ? '1 negócio não pôde ser movido:'
              : `${resumo.falhas.length} negócios não puderam ser movidos:`}
          </p>
          <ul className="grid gap-1 text-muted-foreground">
            {resumo.falhas.map((falha) => (
              <li key={falha.oportunidadeId}>
                <span className="tabular-nums">Negócio {falha.oportunidadeId}</span>: {falha.motivo}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

/** Montado só com o diálogo aberto. A etapa vem do funil recarregado: `usos` cai depois de mover. */
function Conteudo({ pipeline, etapa, onDesativada }) {
  const mover = useMoverNegocios(pipeline.id);
  const atualizar = useAtualizarOpcao(pipeline.id);
  const listas = useListas();
  const [destinoId, setDestinoId] = useState('');
  const [motivo, setMotivo] = useState('');
  const [erro, setErro] = useState(null);
  const [resposta, setResposta] = useState(null);

  const destinos = destinosDoMover(pipeline.status, etapa.id);
  const destino = destinos.find((item) => item.valor === destinoId);
  const pedeMotivo = destinoPedeMotivo(destino);
  const motivos = (listas.data?.[TIPOS_LISTA.MOTIVO_PERDA] ?? [])
    .filter((opcao) => opcao.ativo)
    .map((opcao) => ({ valor: opcao.key, rotulo: opcao.label }));
  const textos = textosDeUso(etapa);
  const ocupado = mover.isPending || atualizar.isPending;
  const semNegocios = podeConcluirDesativacao(etapa);

  function handleMover() {
    const resultado = corpoDoMoverNegocios({ destinoId, motivoPerda: motivo }, destino);

    if ('erro' in resultado) {
      setErro(resultado.erro);

      return;
    }

    setErro(null);
    mover.mutate({ opcaoId: etapa.id, corpo: resultado.corpo }, { onSuccess: setResposta });
  }

  function handleDesativar() {
    atualizar.mutate(
      { tipo: TIPOS_LISTA.STATUS, id: etapa.id, parcial: { ativo: false } },
      { onSuccess: () => onDesativada(etapa.label) },
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm">{textos.usos}</p>
      <Surge visivel={Boolean(textos.foraDoQuadro)}>
        <p className="text-sm text-muted-foreground">{textos.foraDoQuadro}</p>
      </Surge>

      <Surge visivel={!semNegocios}>
        <div className="flex flex-col gap-3">
          <div>
            <CampoForm
              erro={erro && !destinoId ? erro : null}
              id="mover-destino"
              label="Etapa de destino"
            >
              {(controle) => (
                <SelectSimples
                  {...controle}
                  disabled={ocupado || destinos.length === 0}
                  onChange={(valor) => {
                    setDestinoId(valor);
                    setErro(null);
                  }}
                  opcoes={destinos}
                  placeholder="Escolha a etapa"
                  value={destinoId}
                />
              )}
            </CampoForm>
            <Recolhivel aberto={Boolean(pedeMotivo)}>
              <div className="pt-3">
                <CampoForm
                  erro={erro && destinoId && !motivo ? erro : null}
                  id="mover-motivo"
                  label="Motivo da perda"
                  obrigatorio
                >
                  {(controle) => (
                    <SelectSimples
                      {...controle}
                      disabled={ocupado}
                      onChange={(valor) => {
                        setMotivo(valor);
                        setErro(null);
                      }}
                      opcoes={motivos}
                      placeholder="Escolha o motivo"
                      value={motivo}
                    />
                  )}
                </CampoForm>
              </div>
            </Recolhivel>
          </div>

          <Surge gap={3} visivel={destinos.length === 0}>
            <FieldError message="Não há outra etapa ativa neste funil para receber os negócios." />
          </Surge>
        </div>
      </Surge>

      <Surge visivel={Boolean(resposta)}>
        {resposta && <ResultadoDoMover resposta={resposta} />}
      </Surge>
      <Surge visivel={Boolean(mover.error ?? atualizar.error)}>
        <ApiErrorAlert
          error={mover.error ?? atualizar.error}
          id="etapa-em-uso-erro"
          title={mover.error ? 'Não foi possível mover os negócios' : 'Não foi possível desativar'}
        />
      </Surge>

      <DialogFooter>
        <DialogClose render={<Button disabled={ocupado} type="button" variant="outline" />}>
          {resposta || semNegocios ? 'Fechar' : 'Cancelar'}
        </DialogClose>
        {semNegocios ? (
          <Button
            aria-busy={atualizar.isPending}
            disabled={ocupado}
            loading={atualizar.isPending}
            loadingText="Desativando…"
            onClick={handleDesativar}
            type="button"
            variant="destructive"
          >
            Desativar etapa
          </Button>
        ) : (
          <Button
            aria-busy={mover.isPending}
            disabled={ocupado || destinos.length === 0}
            loading={mover.isPending}
            loadingText="Movendo…"
            onClick={handleMover}
            type="button"
          >
            Mover negócios para…
          </Button>
        )}
      </DialogFooter>
    </div>
  );
}

/**
 * @param {{
 *   pipeline: import('../../api/pipelines.api').Pipeline,
 *   etapaId: string | null,
 *   onOpenChange: (open: boolean) => void,
 *   onDesativada: (nome: string) => void,
 * }} props aberto enquanto houver `etapaId`
 */
export function EtapaEmUsoDialog({ pipeline, etapaId, onOpenChange, onDesativada }) {
  const etapa = pipeline.status.find((item) => item.id === etapaId);

  return (
    <Dialog onOpenChange={onOpenChange} open={Boolean(etapa)}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Desativar etapa em uso</DialogTitle>
          <DialogDescription>
            Desativar tira a etapa dos seletores e do quadro, sem apagar o histórico.
          </DialogDescription>
        </DialogHeader>
        {etapa && (
          <Conteudo
            etapa={etapa}
            onDesativada={(nome) => {
              onOpenChange(false);
              onDesativada(nome);
            }}
            pipeline={pipeline}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
