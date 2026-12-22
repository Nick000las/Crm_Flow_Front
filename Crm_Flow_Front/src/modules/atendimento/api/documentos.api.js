/**
 * @file Cliente HTTP do envio de documentos, da validade por trecho e da trilha de auditoria
 * (S3-F07): `/atendimento/conhecimento/documentos`. Só DONO com a flag `atendimento.ia`.
 */
/**
 * @typedef {{ id: string, posicao: number, pagina: number | null, texto: string, tokens: number,
 *   validoAte: string | null, situacao: 'vigente' | 'vencido' }} TrechoDoDocumento
 * @typedef {{
 *   id: string, documentoId: string, trechoId: string | null, posicaoDoTrecho: number | null,
 *   nome: string, campo: 'validade' | 'arquivamento' | 'categoria', antes: string | null,
 *   depois: string | null, usuario: { id: string, nome: string } | null, criadaEm: string,
 * }} RegistroDeAuditoria
 */

const BASE = '/atendimento/conhecimento/documentos';

/**
 * 201. 400 em `fields.arquivo` ou `fields.validoAte`; 409 duplicado ou limite.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ arquivo: File, validoAte?: string }} envio
 */
export function enviarDocumento(authApi, { arquivo, validoAte }) {
  const formData = new FormData();

  if (validoAte) {
    formData.append('validoAte', validoAte);
  }

  formData.append('arquivo', arquivo, arquivo.name);

  return authApi.upload(BASE, formData);
}

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} id
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<{ itens: TrechoDoDocumento[] }>}
 */
export function listarTrechos(authApi, id, options) {
  return authApi.get(`${BASE}/${encodeURIComponent(id)}/trechos`, options);
}

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ documentoId: string, trechoId: string, validoAte: string | null }} mudanca
 * @returns {Promise<TrechoDoDocumento>}
 */
export function atualizarValidadeDoTrecho(authApi, { documentoId, trechoId, validoAte }) {
  return authApi.put(
    `${BASE}/${encodeURIComponent(documentoId)}/trechos/${encodeURIComponent(trechoId)}`,
    { validoAte },
  );
}

/**
 * Da mais nova para a mais antiga; `cursor` é o `proximoCursor` da página anterior.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string | null} cursor
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<{ itens: RegistroDeAuditoria[], proximoCursor: string | null }>}
 */
export function listarAuditoria(authApi, cursor, options) {
  const consulta = cursor ? `?cursor=${encodeURIComponent(cursor)}` : '';

  return authApi.get(`${BASE}/auditoria${consulta}`, options);
}

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} id
 */
export function reprocessarDocumento(authApi, id) {
  return authApi.post(`${BASE}/${encodeURIComponent(id)}/reprocessar`, {});
}
