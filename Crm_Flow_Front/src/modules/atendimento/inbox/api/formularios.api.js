/**
 * @file Cliente HTTP do envio de anamnese pela conversa (S2-E02, CRM-08): mandar o formulário
 * ativo ao cliente pelo canal e ler a situação de cada envio (enviada, preenchida, expirada).
 * A lista de formulários é a do CRM (`/crm/formularios/disponiveis`).
 */

/**
 * @typedef {'enviada' | 'preenchida' | 'expirada' | null} SituacaoDoFormulario
 *
 * @typedef {{
 *   id: string,
 *   formulario: { id: string, nome: string } | null,
 *   situacao: SituacaoDoFormulario,
 *   enviadaEm: string,
 *   preenchidaEm: string | null,
 *   expiraEm: string | null,
 *   mensagemId: string,
 * }} EnvioDeFormulario
 *
 * @typedef {{ id: string, nome: string, descricao: string | null, validadeDias: number }} FormularioAtivo
 */

/** @param {string} conversaId */
const caminhoDaConversa = (conversaId) =>
  `/atendimento/conversas/${encodeURIComponent(conversaId)}/formularios`;

/**
 * Envios de formulário da conversa, do mais novo para o mais antigo (até 20).
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} conversaId
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<EnvioDeFormulario[]>}
 */
export function listarFormulariosDaConversa(authApi, conversaId, options) {
  return authApi.get(caminhoDaConversa(conversaId), options);
}

/**
 * DONO e OPERADOR. 201 quando sai agora; 200 quando o mesmo formulário já saiu nos últimos 10
 * min (`reaproveitado`). 422 `JANELA_FECHADA` fora da janela de 24 h; 409 se já há um envio em
 * andamento; 422 se a conversa não tem pessoa do CRM; 503 se o canal ou o CRM não responder.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} conversaId
 * @param {string} formularioId
 * @returns {Promise<{ envio: EnvioDeFormulario, reaproveitado: boolean }>}
 */
export function enviarFormularioPelaConversa(authApi, conversaId, formularioId) {
  return authApi.post(caminhoDaConversa(conversaId), { formularioId });
}

/**
 * Formulários ativos e publicados do CRM (o que a ficha pode enviar). Exige a flag do CRM
 * `crm.formularios`; sem ela, a lista vem vazia e a tela explica.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<FormularioAtivo[]>}
 */
export function listarFormulariosAtivos(authApi, options) {
  return authApi.get('/crm/formularios/disponiveis', options);
}
