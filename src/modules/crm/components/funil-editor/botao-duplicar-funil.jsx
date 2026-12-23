/**
 * @file Ação "Duplicar funil" (S2-018), no editor e na lista de funis: cria "X (cópia)" e entrega o
 * funil novo a quem chamou, para abrir no editor. Pede confirmação antes de criar e respeita o
 * limite de funis do plano.
 */
import { useState } from 'react';
import { Copy } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { ModalPresence } from '@/components/motion/modal-presence';
import { Button } from '@/components/ui/button';

import { useDuplicarPipeline, useModelosDeFunil } from '../../hooks/use-pipelines';
import { TEXTO_DO_QUE_A_COPIA_LEVA } from '../../lib/duplicar-funil';
import { estadoDoLimite } from '../../lib/modelos-de-funil';
import { ControleTravado } from '../controle-travado';

/**
 * @param {{
 *   pipeline: import('../../api/pipelines.api').Pipeline,
 *   onDuplicado: (copia: import('../../api/pipelines.api').Pipeline) => void,
 *   className?: string,
 *   comNome?: boolean,
 * }} props `onDuplicado` recebe o funil criado (sem `status`): abra o editor dele; `comNome`: na lista,
 *   o nome do funil completa o rótulo para o leitor de tela
 */
export function BotaoDuplicarFunil({ pipeline, onDuplicado, className, comNome = false }) {
  const modelosQuery = useModelosDeFunil();
  const duplicar = useDuplicarPipeline();
  const limite = estadoDoLimite(modelosQuery.data);
  const motivoId = `pipeline-${pipeline.id}-duplicar-motivo`;
  const [confirmando, setConfirmando] = useState(false);

  return (
    <div className={className}>
      <ControleTravado motivo={limite.motivo} motivoId={motivoId}>
        <Button
          aria-describedby={limite.motivo ? motivoId : undefined}
          className={limite.motivo ? 'pointer-events-none' : undefined}
          disabled={duplicar.isPending || limite.noLimite}
          loading={duplicar.isPending}
          loadingText="Duplicando…"
          onClick={() => {
            duplicar.reset();
            setConfirmando(true);
          }}
          size="sm"
          title={TEXTO_DO_QUE_A_COPIA_LEVA}
          type="button"
          variant="outline"
        >
          <Copy aria-hidden="true" />
          {comNome ? (
            <>
              Duplicar<span className="sr-only"> funil {pipeline.nome}</span>
            </>
          ) : (
            'Duplicar funil'
          )}
        </Button>
      </ControleTravado>
      <ApiErrorAlert
        error={duplicar.error}
        id={`pipeline-${pipeline.id}-duplicar-erro`}
        title="Não foi possível duplicar o funil"
      />
      <ModalPresence>
        {confirmando && (
          <ConfirmationDialog
            confirmLabel="Criar cópia"
            confirmVariant="default"
            description={`Cria um funil novo, "${pipeline.nome} (cópia)". ${TEXTO_DO_QUE_A_COPIA_LEVA}`}
            onClose={() => setConfirmando(false)}
            onConfirm={async () => onDuplicado(await duplicar.mutateAsync(pipeline.id))}
            pendingLabel="Duplicando…"
            title={`Duplicar o funil "${pipeline.nome}"?`}
          />
        )}
      </ModalPresence>
    </div>
  );
}
