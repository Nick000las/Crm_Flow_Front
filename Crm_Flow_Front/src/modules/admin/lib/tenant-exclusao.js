/**
 * @file `DELETE /admin/tenants/:id`: quem pode ser excluído, o corpo com nome e motivo, e o erro 503 do
 * armazenamento, com a mensagem do contrato.
 */
import { ApiError, toApiError } from '../../../services/api-error.js';
import { validarMotivo } from './motivo.js';

/** Texto do back (B8) para o armazenamento que recusou apagar os arquivos. */
export const MENSAGEM_ARQUIVOS_NAO_APAGADOS =
  'Não foi possível apagar os arquivos da empresa. Tente de novo.';

const EXTERNAL_SERVICE_UNAVAILABLE = 'EXTERNAL_SERVICE_UNAVAILABLE';

/** Só a empresa cancelada; o prazo de exportação quem confere é o back (409). */
export const podeExcluirTenant = (tenant) => tenant?.status === 'cancelado';

/**
 * O nome tem de ser igual ao do cadastro, com maiúsculas e acentos; só os espaços das pontas não
 * contam, como no back.
 *
 * @param {{ confirmacaoNome: string, motivo: string }} valores
 * @param {string} nome o da empresa
 * @returns {{ corpo?: { confirmacaoNome: string, motivo: string }, erros?: Record<string, string> }}
 */
export function validarExclusao(valores, nome) {
  const confirmacaoNome = valores.confirmacaoNome.trim();
  const motivo = validarMotivo(valores.motivo);
  const erros = {
    ...(confirmacaoNome !== nome.trim() && {
      confirmacaoNome: 'Digite o nome da empresa exatamente como está no cadastro.',
    }),
    ...('erro' in motivo && { motivo: motivo.erro }),
  };

  return Object.keys(erros).length > 0
    ? { erros }
    : { corpo: { confirmacaoNome, motivo: motivo.motivo } };
}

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
