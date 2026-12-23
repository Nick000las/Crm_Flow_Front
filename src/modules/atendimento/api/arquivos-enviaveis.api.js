/**
 * @file Cliente HTTP da biblioteca de arquivos enviáveis (`/atendimento/arquivos-enviaveis`, S2-D01):
 * lista, envio multipart, edição, arquivar, remoção, URL de leitura e envio manual numa conversa.
 */
/**
 * O DONO gerencia; o OPERADOR lista, abre e envia. Flag `atendimento.inbox`. A API nunca devolve
 * o id do arquivo no armazenamento: a leitura é por URL assinada curta.
 *
 * @typedef {'documento' | 'imagem' | 'audio'} TipoDoArquivo
 * @typedef {'ativo' | 'arquivado'} EstadoDoArquivo
 * @typedef {{
 *   id: string, nome: string, quandoEnviar: string, tipo: TipoDoArquivo, mime: string,
 *   tamanhoBytes: number, tags: string[], estado: EstadoDoArquivo, arquivadoEm: string | null,
 *   criadoEm: string, atualizadoEm: string,
 * }} ArquivoEnviavel
 * @typedef {{
 *   arquivos: number, espacoBytes: number,
 *   tamanhoPorTipoBytes: Record<TipoDoArquivo, number>, tamanhoMaximoDoUploadBytes: number,
 *   mimes: string[], quandoMaximo: number, tagsMaximas: number,
 * }} LimitesDaBiblioteca
 * @typedef {{
 *   itens: ArquivoEnviavel[],
 *   uso: { arquivos: number, ativos: number, espacoBytes: number },
 *   limites: LimitesDaBiblioteca,
 * }} Biblioteca
 */

const BASE = '/atendimento/arquivos-enviaveis';

/** @param {string} id */
const doItem = (id) => `${BASE}/${encodeURIComponent(id)}`;

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<Biblioteca>}
 */
export function listarArquivosEnviaveis(authApi, options) {
  return authApi.get(BASE, options);
}

/**
 * Multipart: campos de texto antes do arquivo. 201. 400 com `details.motivo` (tipo, extensão,
 * executável, tamanho); 409 `limite_de_arquivos`, `limite_de_espaco` ou `duplicado`.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ arquivo: File, nome: string, quandoEnviar: string, tags: string[] }} dados
 * @returns {Promise<ArquivoEnviavel>}
 */
export function enviarArquivoEnviavel(authApi, { arquivo, nome, quandoEnviar, tags }) {
  const form = new FormData();

  form.append('nome', nome);
  form.append('quandoEnviar', quandoEnviar);
  form.append('tags', tags.join(','));
  form.append('arquivo', arquivo);

  return authApi.upload(BASE, form);
}

/**
 * Nome, "quando enviar", etiquetas e/ou estado (`arquivado` tira das listas de envio).
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} id
 * @param {Partial<{ nome: string, quandoEnviar: string, tags: string[], estado: EstadoDoArquivo }>} corpo
 * @returns {Promise<ArquivoEnviavel>}
 */
export function editarArquivoEnviavel(authApi, id, corpo) {
  return authApi.patch(doItem(id), corpo);
}

/**
 * Os bytes só saem do armazenamento se nenhuma mensagem usou o arquivo (`bytesApagados`).
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} id
 * @returns {Promise<{ id: string, bytesApagados: boolean }>}
 */
export function removerArquivoEnviavel(authApi, id) {
  return authApi.delete(doItem(id));
}

/**
 * URL assinada de leitura (até 300 s): para abrir o arquivo em outra aba.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} id
 * @returns {Promise<{ url: string, expiraEm: string, nome: string, mime: string }>}
 */
export function urlDoArquivoEnviavel(authApi, id) {
  return authApi.get(`${doItem(id)}/url`);
}

/**
 * Envio manual numa conversa que a pessoa vê. 201 como o envio de mensagem; 422 `JANELA_FECHADA`
 * fora das 24 h; 409 se o arquivo foi arquivado.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} id
 * @param {string} conversaId
 * @returns {Promise<{ mensagemId: string, envioEstado: string | null, erroMotivo: string | null }>}
 */
export function enviarArquivoDaBiblioteca(authApi, id, conversaId) {
  return authApi.post(`${doItem(id)}/enviar`, { conversaId });
}
