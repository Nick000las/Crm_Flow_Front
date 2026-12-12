/**
 * @file O erro de uma ação da agenda: a recusa do horário (409 do C14) vira uma frase em
 * português que diz o que fazer; qualquer outro erro mostra a mensagem do back.
 */
import { ApiErrorAlert } from '@/components/api-error-alert';
import { Alert } from '@/components/ui/alert';
import { toApiError } from '@/services/api';

import { textoDaRecusa } from '../lib/recusas';

/**
 * @param {{ erro: unknown, titulo: string }} props
 */
export function AvisoDeRecusa({ erro, titulo }) {
  if (!erro) {
    return null;
  }

  const recusa = textoDaRecusa(toApiError(erro));

  if (recusa) {
    return (
      <Alert variant="warning">
        <p className="text-foreground" data-recusa="" role="alert">
          {recusa}
        </p>
      </Alert>
    );
  }

  return <ApiErrorAlert error={erro} title={titulo} />;
}
