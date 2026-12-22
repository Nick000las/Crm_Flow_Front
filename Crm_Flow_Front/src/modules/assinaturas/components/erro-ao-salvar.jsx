/**
 * @file Erro de uma gravação das assinaturas: o aviso geral e, à vista, o que a API recusou e não tem
 * campo na tela.
 */
import { ApiErrorAlert } from '@/components/api-error-alert';

import { errosSemCampo } from '../lib/assinaturas';

/** @param {{ error: unknown, campos?: string[], title?: string }} props `campos`: os que mostram o próprio erro */
export function ErroAoSalvar({ error, campos = [], title = 'Não foi possível salvar' }) {
  if (!error) {
    return null;
  }

  const soltos = errosSemCampo(error, campos);

  return (
    <div className="grid gap-1">
      <ApiErrorAlert error={error} title={title} />
      {soltos.length > 0 && <p className="text-sm text-destructive">{soltos.join('. ')}</p>}
    </div>
  );
}
