/**
 * @file Visibilidade do funil para operadores (aba Acesso do editor): liga e desliga na hora; ocultar
 * o funil padrão pede confirmação.
 */
import { useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { ModalPresence } from '@/components/motion/modal-presence';
import { Surge } from '@/components/motion/surge';
import { Switch } from '@/components/ui/switch';

import { useAtualizarPipeline } from '../../hooks/use-pipelines';

/**
 * Vale só para OPERADOR. Ocultar o padrão pede confirmação: é onde o que o
 * OPERADOR cria nasce, e a pessoa pode sumir para ele.
 *
 * @param {{ pipeline: import('../../api/pipelines.api').Pipeline }} props
 */
export function VisibilidadeDoPipeline({ pipeline }) {
  const atualizar = useAtualizarPipeline();
  const [confirmando, setConfirmando] = useState(false);
  const id = `pipeline-${pipeline.id}-visivel`;
  const visivel = atualizar.isPending
    ? atualizar.variables.parcial.visivelOperador
    : pipeline.visivelOperador;

  function salvar(visivelOperador) {
    return atualizar.mutateAsync({ id: pipeline.id, parcial: { visivelOperador } });
  }

  return (
    <>
      <label className="flex items-center gap-2 text-sm" htmlFor={id}>
        <Switch
          checked={visivel}
          disabled={atualizar.isPending}
          id={id}
          onCheckedChange={(proximo) =>
            pipeline.padrao && !proximo ? setConfirmando(true) : salvar(proximo).catch(() => {})
          }
        />
        Visível para operadores
      </label>
      <Surge gap={3} visivel={!confirmando && Boolean(atualizar.error)}>
        <ApiErrorAlert
          error={confirmando ? null : atualizar.error}
          id={`${id}-erro`}
          title="Não foi possível mudar a visibilidade"
        />
      </Surge>
      <ModalPresence>
        {confirmando && (
          <ConfirmationDialog
            confirmLabel="Ocultar"
            description="O que os operadores criarem neste funil deixa de aparecer para eles, se o lead não tiver outro negócio visível."
            onClose={() => setConfirmando(false)}
            onConfirm={() => salvar(false)}
            pendingLabel="Ocultando…"
            title="Ocultar o funil padrão dos operadores?"
          />
        )}
      </ModalPresence>
    </>
  );
}
