/**
 * @file Tratamento de erro de `DELETE /admin/tenants/:id`, preservando a mensagem de contrato para 503 de armazenamento.
 */
import { ApiError, toApiError } from '../../../services/api-error.js';

/** Texto do back (B8) para o armazenamento que recusou apagar os arquivos. */
export const MENSAGEM_ARQUIVOS_NAO_APAGADOS =
  'Não foi possível apagar os arquivos da empresa. Tente de novo.';

const EXTERNAL_SERVICE_UNAVAILABLE = 'EXTERNAL_SERVICE_UNAVAILABLE';

/**
 * Erro do `DELETE /admin/tenants/:id`. O 503 `EXTERNAL_SERVICE_UNAVAILABLE`
 * (B8) quer dizer que a empresa continua existindo: a mensagem é sempre a
 * do contrato, mesmo que o cliente HTTP tenha descartado a do corpo (5xx
 * sem o envelope canônico). Os demais saem como vieram.
 *
 * @param {unknown} error
 * @returns {ApiError}
 */
export function erroDaExclusao(error) {
  const apiError = toApiError(error);

  if (apiError.status === 503 && apiError.code === EXTERNAL_SERVICE_UNAVAILABLE) {
    return new ApiError(MENSAGEM_ARQUIVOS_NAO_APAGADOS, {
      status: 503,
      code: apiError.code,
      requestId: apiError.requestId,
    });
  }

  return apiError;
}
