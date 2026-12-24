/**
 * @file Ação "Duplicar funil" (S2-018), no menu do editor e na lista de funis: cria "X (cópia)" e
 * entrega o funil novo a quem chamou, para abrir no editor. Pede confirmação antes de criar e
 * respeita o limite de funis do plano.
 */
import { useState } from 'react';
import { Copy } from 'lucide-react';

import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { ModalPresence } from '@/components/motion/modal-presence';
import { Button } from '@/components/ui/button';

import { useDuplicarPipeline, useModelosDeFunil } from '../../hooks/use-pipelines';
import { TEXTO_DO_QUE_A_COPIA_LEVA } from '../../lib/duplicar-funil';
import { estadoDoLimite } from '../../lib/modelos-de-funil';
import { ControleTravado } from '../controle-travado';

/**
 * A confirmação de "Duplicar funil", para quem tem o próprio botão ou item de menu.
 *
 * @param {{
 *   pipeline: import('../../api/pipelines.api').Pipeline,
 *   aberta: boolean,
 *   onClose: () => void,
 *   onDuplicado: (copia: import('../../api/pipelines.api').Pipeline) => void,
 * }} props `onDuplicado` recebe o funil criado (sem `status`): abra o editor dele
 */
export function ConfirmarDuplicarFunil({ pipeline, aberta, onClose, onDuplicado }) {
  const duplicar = useDuplicarPipeline();

  return (
    <ModalPresence>
      {aberta && (
        <ConfirmationDialog
          confirmLabel="Criar cópia"
          confirmVariant="default"
          description={`Cria um funil novo, "${pipeline.nome} (cópia)". ${TEXTO_DO_QUE_A_COPIA_LEVA}`}
          onClose={onClose}
          onConfirm={async () => onDuplicado(await duplicar.mutateAsync(pipeline.id))}
          pendingLabel="Duplicando…"
          title={`Duplicar o funil "${pipeline.nome}"?`}
        />
      )}
    </ModalPresence>
  );
}

/**
 * @param {{
 *   pipeline: import('../../api/pipelines.api').Pipeline,
 *   onDuplicado: (copia: import('../../api/pipelines.api').Pipeline) => void,
 *   className?: string,
 * }} props
 */
export function BotaoDuplicarFunil({ pipeline, onDuplicado, className }) {
  const limite = estadoDoLimite(useModelosDeFunil().data);
  const motivoId = `pipeline-${pipeline.id}-duplicar-motivo`;
  const [confirmando, setConfirmando] = useState(false);

  return (
    <div className={className}>
      <ControleTravado motivo={limite.motivo} motivoId={motivoId}>
        <Button
          aria-describedby={limite.motivo ? motivoId : undefined}
          className={limite.motivo ? 'pointer-events-none' : undefined}
          disabled={limite.noLimite}
          onClick={() => setConfirmando(true)}
          size="sm"
          title={TEXTO_DO_QUE_A_COPIA_LEVA}
          type="button"
          variant="outline"
        >
          <Copy aria-hidden="true" />
          Duplicar<span className="sr-only"> funil {pipeline.nome}</span>
        </Button>
      </ControleTravado>
      <ConfirmarDuplicarFunil
        aberta={confirmando}
        onClose={() => setConfirmando(false)}
        onDuplicado={onDuplicado}
        pipeline={pipeline}
      />
    </div>
  );
}
