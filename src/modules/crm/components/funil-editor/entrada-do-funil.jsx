/**
 * @file Etapa Entrada do funil (S2-016), na aba Etapas: liga e desliga na hora e mostra a etapa
 * fixa no início. Desligar com negócios dentro pede confirmação: eles vão para a próxima etapa
 * aberta.
 */
import { useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { ModalPresence } from '@/components/motion/modal-presence';
import { Recolhivel } from '@/components/motion/recolhivel';
import { TextoCortado } from '@/components/texto-cortado';
import { Switch } from '@/components/ui/switch';

import { useAtualizarPipeline } from '../../hooks/use-pipelines';
import { entradaDoFunil, TEXTOS_DA_ENTRADA } from '../../lib/entrada-do-quadro';
import { CorDaEtapa } from './linha-etapa';

const contagem = (total) =>
  `${total.toLocaleString('pt-BR')} ${total === 1 ? 'negócio' : 'negócios'}`;

/**
 * @param {{
 *   pipeline: import('../../api/pipelines.api').Pipeline,
 *   podeEditar: boolean,
 * }} props  `pipeline` com todas as etapas, a Entrada inclusive
 */
export function EntradaDoFunil({ pipeline, podeEditar }) {
  const atualizar = useAtualizarPipeline();
  const [confirmando, setConfirmando] = useState(false);
  const { ativa, key } = entradaDoFunil(pipeline);
  const etapa = pipeline.status.find((item) => item.key === key);
  const negocios = etapa?.usos ?? 0;
  const id = `pipeline-${pipeline.id}-entrada`;
  const ligada = atualizar.isPending ? atualizar.variables.parcial.entradaAtiva : ativa;

  function salvar(entradaAtiva) {
    return atualizar.mutateAsync({ id: pipeline.id, parcial: { entradaAtiva } });
  }

  return (
    <section aria-label="Etapa Entrada" className="grid gap-2" data-tour="funil-editor-entrada">
      {podeEditar && (
        <label className="flex items-center gap-2 text-sm" htmlFor={id}>
          <Switch
            checked={ligada}
            disabled={atualizar.isPending}
            id={id}
            onCheckedChange={(proximo) =>
              !proximo && negocios > 0 ? setConfirmando(true) : salvar(proximo).catch(() => {})
            }
          />
          {TEXTOS_DA_ENTRADA.ROTULO_DO_TOGGLE}
        </label>
      )}
      {/* Sem `gap` entre eles: o espaço da etapa vai dentro do painel, para abrir junto. */}
      <div>
        <p className="text-xs text-muted-foreground">
          {podeEditar || ativa ? TEXTOS_DA_ENTRADA.AJUDA : 'Este funil não tem etapa Entrada.'}
        </p>

        <Recolhivel aberto={Boolean(atualizar.error) && !confirmando}>
          <ApiErrorAlert
            className="mt-2"
            error={atualizar.error}
            id={`${id}-erro`}
            title="Não foi possível mudar a etapa Entrada"
          />
        </Recolhivel>

        <Recolhivel aberto={Boolean(ativa && etapa)}>
          {etapa && (
            <ul aria-label="Entrada, fixa no início" className="pt-2">
              <li className="flex min-h-14 items-center gap-3 rounded-xl border border-border bg-card px-3 py-2">
                <CorDaEtapa etapa={etapa} />
                <div className="grid min-w-0 flex-1 gap-0.5">
                  <TextoCortado className="truncate text-sm font-medium">
                    {etapa.label}
                  </TextoCortado>
                  <p className="text-xs text-muted-foreground">Fixa no início</p>
                </div>
                <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                  {negocios > 0 ? contagem(negocios) : 'Sem negócios'}
                </span>
              </li>
            </ul>
          )}
        </Recolhivel>
      </div>

      <ModalPresence>
        {confirmando && (
          <ConfirmationDialog
            confirmLabel="Desligar Entrada"
            description={`${contagem(negocios)} na Entrada. ${TEXTOS_DA_ENTRADA.AJUDA_AO_DESLIGAR}`}
            onClose={() => setConfirmando(false)}
            onConfirm={() => salvar(false)}
            pendingLabel="Desligando…"
            title="Desligar a etapa Entrada?"
          />
        )}
      </ModalPresence>
    </section>
  );
}
