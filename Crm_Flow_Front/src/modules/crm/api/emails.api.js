/**
 * @file E-mail do lead (Negócio M6.4, `crm.email`): endereço da empresa, e-mails do lead, envio,
 * anexos e triagem. O conteúdo é sempre texto puro. A triagem e a troca do endereço são só do
 * DONO; na sessão de suporte, o back barra as escritas e a triagem inteira.
 */
/**
 * @typedef {{
 *   id: string,
 *   nome: string | null,
 *   mime: string | null,
 *   tamanho: number | null,
 *   disponivel: boolean,
 *   motivo: string | null,
 * }} AnexoDoEmail
 *
 * @typedef {{
 *   id: string,
 *   criadoEm: string,
 *   direcao: 'entrada' | 'saida',
 *   estado: 'recebido' | 'enviando' | 'enviado' | 'falhou',
 *   motivo: string | null,
 *   remetente: string | null,
 *   remetenteNome: string | null,
 *   destinatario: string | null,
 *   assunto: string | null,
 *   resposta: string | null,
 *   texto: string | null,
 *   outroRemetente: boolean,
 *   automatica: boolean,
 *   autor: { id: string, nome: string } | null,
 *   emRespostaA: string | null,
 *   anexos: AnexoDoEmail[],
 * }} EmailDoLead  `resposta`: só o trecho novo; `texto`: o e-mail inteiro
 *
 * @typedef {{
 *   endereco: string | null,
 *   recebimentoDisponivel: boolean,
 *   envioDisponivel: boolean,
 *   limiteDiario: number,
 *   enviadosHoje: number,
 * }} ConfigEmail
 */

const ROTA_CONFIG = '/crm/configuracoes/email';
const ROTA_TRIAGEM = '/crm/emails/triagem';

const rotaDoLead = (leadId) => `/crm/leads/${encodeURIComponent(leadId)}/emails`;
const pagina = ({ pagina: numero, tamanho }) =>
  new URLSearchParams({ pagina: String(numero), tamanho: String(tamanho) });

/** @typedef {import('@/hooks/create-auth-session').AuthApi} AuthApi */
/** @typedef {{ pagina: number, tamanho: number }} Pagina */

/**
 * `endereco: null` quando o recebimento está indisponível.
 *
 * @param {AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<ConfigEmail>}
 */
export function obterConfigEmail(authApi, options) {
  return authApi.get(ROTA_CONFIG, options);
}

/**
 * Só o que vem antes do @. 400 (inválido ou reservado) e 409 (de outra empresa, ou já usou 10)
 * em `endereco`. O antigo continua recebendo.
 *
 * @param {AuthApi} authApi
 * @param {string} endereco
 * @returns {Promise<ConfigEmail>}
 */
export function trocarEndereco(authApi, endereco) {
  return authApi.put(ROTA_CONFIG, { endereco });
}

/**
 * Do mais novo para o mais antigo. 403 `FORBIDDEN`: o papel não vê o campo e-mail do lead.
 *
 * @param {AuthApi} authApi
 * @param {string} leadId
 * @param {Pagina} paginacao
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<{ itens: EmailDoLead[], total: number, pagina: number, tamanho: number, destinatario: string | null, optOutEmail: boolean }>}
 */
export function listarEmailsDoLead(authApi, leadId, paginacao, options) {
  return authApi.get(`${rotaDoLead(leadId)}?${pagina(paginacao)}`, options);
}

/**
 * A falha do provedor também responde 201: ler o `estado` do item. A mesma `chave` devolve o
 * envio já feito (200), sem mandar de novo; usada em outro lead, 409 em `chave`.
 *
 * @param {AuthApi} authApi
 * @param {string} leadId
 * @param {{ chave: string, assunto: string, texto: string, emRespostaA?: string }} corpo
 * @returns {Promise<EmailDoLead>}
 */
export function enviarEmail(authApi, leadId, corpo) {
  return authApi.post(rotaDoLead(leadId), corpo);
}

/**
 * Link curto: pedir na hora do clique e não guardar.
 *
 * @param {AuthApi} authApi
 * @param {string} anexoId
 * @returns {Promise<{ url: string, expiraEm: string }>}
 */
export function obterAnexoDoEmail(authApi, anexoId) {
  return authApi.get(`/crm/emails/anexos/${encodeURIComponent(anexoId)}`);
}

/**
 * @param {AuthApi} authApi
 * @param {Pagina} paginacao
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<{ itens: EmailDoLead[], total: number, pagina: number, tamanho: number }>} o
 *   `motivo` do item é o da triagem
 */
export function listarTriagem(authApi, paginacao, options) {
  return authApi.get(`${ROTA_TRIAGEM}?${pagina(paginacao)}`, options);
}

/**
 * 404: já saiu da triagem ou o lead não está ativo. Os anexos baixam depois.
 *
 * @param {AuthApi} authApi
 * @param {string} emailId
 * @param {string} leadId
 * @returns {Promise<EmailDoLead>}
 */
export function vincularEmail(authApi, emailId, leadId) {
  return authApi.post(`${ROTA_TRIAGEM}/${encodeURIComponent(emailId)}/vincular`, { leadId });
}

/** Apaga sem volta. @param {AuthApi} authApi @param {string} emailId */
export function descartarEmail(authApi, emailId) {
  return authApi.delete(`${ROTA_TRIAGEM}/${encodeURIComponent(emailId)}`);
}
