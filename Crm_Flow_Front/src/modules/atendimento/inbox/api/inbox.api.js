/**
 * @file Cliente HTTP da caixa de entrada (S1-E01): lista de conversas, cabeçalho, mensagens com
 * cursor, envio de texto e "lida" ao abrir.
 */
/**
 * Página por cursor: `proximoCursor` é `null` na última.
 *
 * @template T
 * @typedef {{ itens: T[], proximoCursor: string | null }} Pagina
 */

/**
 * @typedef {{
 *   id: string,
 *   direcao: 'entrada' | 'saida',
 *   tipo: string,
 *   resumo: string | null,
 *   statusEntrega: string | null,
 *   envioEstado: string | null,
 *   em: string,
 * }} UltimaMensagem
 *
 * @typedef {{
 *   id: string,
 *   status: 'aberta' | 'pausada' | 'resolvida',
 *   modoIa: string,
 *   canal: { id: string, nome: string, tipo: string },
 *   contato: { id: string, nomePerfil: string | null, telefone: string | null },
 *   pessoa: { id: string, nome: string | null, situacao: string | null } | null,
 *   responsavel: { id: string, nome: string | null } | null,
 *   ultimaMensagem: UltimaMensagem | null,
 *   atividadeEm: string | null,
 *   criadaEm?: string | null,
 *   janelaAbertaAte?: string | null,
 * }} Conversa
 *
 * @typedef {{
 *   id: string,
 *   direcao: 'entrada' | 'saida',
 *   tipo: string,
 *   tipoExterno: string | null,
 *   conteudo: string | null,
 *   transcricao: string | null,
 *   template: { nome: string } | null,
 *   midia: { arquivoId: string, mime: string | null, nome: string | null, disponivel: boolean } | null,
 *   autor: { tipo: 'cliente' | 'atendente' | 'bot' | 'sistema', usuarioId: string | null, nome: string | null },
 *   statusEntrega: string | null,
 *   envioEstado: string | null,
 *   erroCodigo: string | null,
 *   erroMotivo: string | null,
 *   respondendoA: string | null,
 *   criadaEm: string,
 * }} Mensagem
 */

const BASE = '/atendimento/conversas';

/** @param {string} id */
const daConversa = (id) => `${BASE}/${encodeURIComponent(id)}`;

/** @param {Record<string, string | number | null | undefined>} params */
function comQuery(caminho, params) {
  const query = new URLSearchParams();

  for (const [chave, valor] of Object.entries(params)) {
    if (valor !== null && valor !== undefined && valor !== '') {
      query.set(chave, String(valor));
    }
  }

  const texto = query.toString();

  return texto ? `${caminho}?${texto}` : caminho;
}

/**
 * Da atividade mais recente para a mais antiga.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ escopo?: string, limite?: number, cursor?: string | null }} filtro
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<Pagina<Conversa>>}
 */
export function listarConversas(authApi, filtro, options) {
  return authApi.get(comQuery(BASE, filtro), options);
}

/**
 * Cabeçalho, com `janelaAbertaAte` (fim da janela de 24 h, ou `null` se o cliente nunca
 * escreveu). 404 para conversa que o leitor não vê.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} conversaId
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<Conversa>}
 */
export function obterConversa(authApi, conversaId, options) {
  return authApi.get(daConversa(conversaId), options);
}

/**
 * Da mais nova para a mais antiga.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} conversaId
 * @param {{ limite?: number, cursor?: string | null }} filtro
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<Pagina<Mensagem>>}
 */
export function listarMensagens(authApi, conversaId, filtro, options) {
  return authApi.get(comQuery(`${daConversa(conversaId)}/mensagens`, filtro), options);
}

/**
 * 201 com `envioEstado: 'pendente'`: o resultado final chega pelo socket. 422
 * `JANELA_FECHADA` (com `details.janelaAbertaAte`) fora da janela de 24 h.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} conversaId
 * @param {{ tipo: 'texto', texto: string }} mensagem
 * @returns {Promise<{ mensagemId: string, envioEstado: string | null, erroMotivo: string | null }>}
 */
export function enviarMensagem(authApi, conversaId, mensagem) {
  return authApi.post(`${daConversa(conversaId)}/mensagens`, mensagem);
}

/**
 * A última mensagem recebida vira "lida" no WhatsApp do cliente. Falha do canal não vira erro.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} conversaId
 * @returns {Promise<{ marcada: boolean, motivo?: string }>}
 */
export function marcarComoLida(authApi, conversaId) {
  return authApi.post(`${daConversa(conversaId)}/lida`, {});
}
