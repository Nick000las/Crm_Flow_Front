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
import { Card } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';

import { useAtualizarPipeline } from '../../hooks/use-pipelines';
import { entradaDoFunil, TEXTOS_DA_ENTRADA } from '../../lib/entrada-do-quadro';
import { OpcaoBadge } from '../opcao-badge';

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

        <ApiErrorAlert
          className="mt-2"
          error={confirmando ? null : atualizar.error}
          id={`${id}-erro`}
          title="Não foi possível mudar a etapa Entrada"
        />

        <Recolhivel aberto={Boolean(ativa && etapa)}>
          {etapa && (
            <ul aria-label="Entrada, fixa no início" className="flex pt-2">
              <li>
                <Card className="w-56 gap-2 p-3" layout="plain">
                  <OpcaoBadge opcao={etapa} />
                  <p className="text-xs text-muted-foreground">
                    Fixa no início ·{' '}
                    <span className="tabular-nums">
                      {negocios > 0 ? contagem(negocios) : 'Sem negócios'}
                    </span>
                  </p>
                </Card>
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
