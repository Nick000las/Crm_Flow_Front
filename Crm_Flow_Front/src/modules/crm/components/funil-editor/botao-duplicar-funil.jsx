/**
 * @file Ação "Duplicar funil" (S2-018), no editor e na lista de funis: cria "X (cópia)" e entrega o
 * funil novo a quem chamou, para abrir no editor. Respeita o limite de funis do plano.
 */
import { Copy } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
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
 * }} props `onDuplicado` recebe o funil criado (sem `status`): abra o editor dele
 */
export function BotaoDuplicarFunil({ pipeline, onDuplicado, className }) {
  const modelosQuery = useModelosDeFunil();
  const duplicar = useDuplicarPipeline();
  const limite = estadoDoLimite(modelosQuery.data);
  const motivoId = `pipeline-${pipeline.id}-duplicar-motivo`;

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
            duplicar.mutate(pipeline.id, { onSuccess: onDuplicado });
          }}
          size="sm"
          title={TEXTO_DO_QUE_A_COPIA_LEVA}
          type="button"
          variant="outline"
        >
          <Copy aria-hidden="true" />
          Duplicar funil
        </Button>
      </ControleTravado>
      <ApiErrorAlert
        error={duplicar.error}
        id={`pipeline-${pipeline.id}-duplicar-erro`}
        title="Não foi possível duplicar o funil"
      />
    </div>
  );
}
