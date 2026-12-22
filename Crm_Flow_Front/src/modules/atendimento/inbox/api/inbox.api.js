/**
 * @file Cliente HTTP da caixa de entrada (S1-E01): lista de conversas, cabeçalho, mensagens com
 * cursor, envio de texto e "lida" ao abrir.
 */
/**
 * @typedef {{ id: string, nome: string | null }} PessoaDoEvento
 *
 * @typedef {{ gatilho: string, motivo: string | null, termo: string | null }} TransbordoDoEvento
 *
 * @typedef {{
 *   id: string,
 *   tipo: 'atribuicao' | 'transferencia' | 'roteamento' | 'transbordo',
 *   criadoEm: string,
 *   nota: string | null,
 *   autor: PessoaDoEvento | null,
 *   de: PessoaDoEvento | null,
 *   para: PessoaDoEvento | null,
 *   transbordo?: TransbordoDoEvento | null,
 * }} EventoDaConversa
 *
 * @typedef {{ id: string, nome: string, papel: string }} Destino
 */

/**
 * Página por cursor: `proximoCursor` é `null` na última.
 *
 * @template T
 * @typedef {{ itens: T[], proximoCursor: string | null }} Pagina
 */

/**
 * @typedef {{
 *   pessoaId: string,
 *   nome: string | null,
 *   telefone: string | null,
 *   email: string | null,
 *   situacao: 'ativa' | 'arquivada',
 *   criadaEm: string,
 * }} PessoaParaVinculo
 *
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
 *   oportunidadeId: string,
 *   pipelineId: string,
 *   pipelineNome: string,
 *   etapaId: string,
 *   etapaNome: string,
 *   valor: number | null,
 *   moeda: string,
 * }} ResumoDaVenda  a oportunidade aberta mais recente da pessoa (S1-E08); `etapaId` é a chave
 *   do status no CRM
 *
 * @typedef {{
 *   id: string,
 *   status: 'aberta' | 'pausada' | 'resolvida',
 *   modoIa: string,
 *   canal: { id: string, nome: string, tipo: string },
 *   contato: { id: string, nomePerfil: string | null, telefone: string | null },
 *   pessoa: { id: string, nome: string | null, situacao: string | null } | null,
 *   oportunidade?: ResumoDaVenda | null,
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
 *   leituraDaImagem?: { tipo: string | null, nota: string, origem?: 'imagem' | 'documento' } | null,
 *   orcamentoEnviado?: { numero: number } | null,
 *   template: { nome: string } | null,
 *   midia: { arquivoId: string, mime: string | null, nome: string | null, disponivel: boolean } | null,
 *   autor: { tipo: 'cliente' | 'atendente' | 'bot' | 'sistema', usuarioId: string | null, nome: string | null },
 *   statusEntrega: string | null,
 *   envioEstado: string | null,
 *   erroCodigo: string | null,
 *   erroMotivo: string | null,
 *   respondendoA: string | null,
 *   criadaEm: string,
 *   seq?: string | null,
 * }} Mensagem  `orcamentoEnviado`: o PDF do orçamento que o bot enviou (S2-D04). `seq`: ordem de gravação (BIGINT em texto, R-28), desempata `criadaEm` igual
 */

import { CAMPO_DO_ARQUIVO } from '../anexo-constants';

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
 * As contagens dos filtros (INB-03 e S1-D03).
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<{ minhas: number, semDono: number, comBot: number, aguardandoHumano: number,
 *   aguardandoAprovacao: number, encerradas: number }>}
 */
export function contarConversas(authApi, options) {
  return authApi.get(`${BASE}/contagens`, options);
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
 * Passo 1 do envio de mídia: sobe o arquivo (multipart, campo `arquivo`). 400 com o campo (`mime`
 * ou `tamanho`) se o canal não aceita; 503 se o armazenamento está fora.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} conversaId
 * @param {File} arquivo
 * @returns {Promise<{ arquivoId: string, midia: string, mime: string, tamanho: number }>}
 */
export function enviarArquivo(authApi, conversaId, arquivo) {
  const formData = new FormData();

  formData.append(CAMPO_DO_ARQUIVO, arquivo, arquivo.name);

  return authApi.upload(`${daConversa(conversaId)}/arquivos`, formData);
}

/**
 * Passo 2: a mensagem de mídia referenciando o `arquivoId` (mesmo 201 e mesmo 422 do texto).
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} conversaId
 * @param {{ tipo: 'midia', midia: string, arquivoId: string, legenda?: string, nomeDoArquivo?: string }} mensagem
 * @returns {Promise<{ mensagemId: string, envioEstado: string | null, erroMotivo: string | null }>}
 */
export function enviarMensagemDeMidia(authApi, conversaId, mensagem) {
  return authApi.post(`${daConversa(conversaId)}/mensagens`, mensagem);
}

/**
 * URL assinada e curta da mídia de uma mensagem (S1-E05). 404/410: arquivo indisponível.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} conversaId
 * @param {string} mensagemId
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<{ url: string, expiraEm: string, mime: string | null, nome: string | null, tamanho: number | null }>}
 */
export function obterMidia(authApi, conversaId, mensagemId, options) {
  return authApi.get(
    `${daConversa(conversaId)}/mensagens/${encodeURIComponent(mensagemId)}/midia`,
    options,
  );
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

/**
 * Pega a conversa para si (sem `paraUsuarioId`) ou, só o DONO, atribui a alguém. 409 se outra
 * pessoa pegou antes.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} conversaId
 * @param {{ paraUsuarioId?: string }} [corpo]
 * @returns {Promise<{ conversaId: string, responsavelId: string | null, alterou: boolean }>}
 */
export function atribuirConversa(authApi, conversaId, corpo = {}) {
  return authApi.post(`${daConversa(conversaId)}/atribuir`, corpo);
}

/**
 * Transfere para outro usuário, com nota opcional de até 500 caracteres.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} conversaId
 * @param {{ paraUsuarioId: string, nota?: string }} corpo
 * @returns {Promise<{ conversaId: string, responsavelId: string, alterou: boolean }>}
 */
export function transferirConversa(authApi, conversaId, corpo) {
  return authApi.post(`${daConversa(conversaId)}/transferir`, corpo);
}

/**
 * Atribuições e transferências, do mais antigo ao mais novo.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} conversaId
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<{ itens: EventoDaConversa[] }>}
 */
/**
 * S2-C04: de onde veio uma resposta do bot (documentos com página, rotina, regras, FAQ, dados
 * fixos e catálogo). Só títulos e ids, e um trecho curto mascarado. 404 se a mensagem não saiu de
 * uma rodada do bot ou se a conversa não é visível ao leitor.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} conversaId
 * @param {string} mensagemId
 * @param {{ signal?: AbortSignal }} [options]
 */
export function obterFonteDaMensagem(authApi, conversaId, mensagemId, options) {
  return authApi.get(
    `${daConversa(conversaId)}/mensagens/${encodeURIComponent(mensagemId)}/fonte`,
    options,
  );
}

export function listarHistorico(authApi, conversaId, options) {
  return authApi.get(`${daConversa(conversaId)}/historico`, options);
}

/**
 * Quem pode receber uma conversa (DONO e OPERADOR ativos).
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<{ itens: Destino[] }>}
 */
export function listarDestinos(authApi, options) {
  return authApi.get('/atendimento/usuarios-para-transferencia', options);
}

/**
 * Pessoas do CRM que o leitor pode vincular à conversa (até 10, pelo texto da busca). Quem não
 * aparece aqui (lixeira, anonimizada, pipeline oculto) não se vincula. 404 para conversa que o
 * leitor não vê.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} conversaId
 * @param {{ busca: string }} filtro
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<{ itens: PessoaParaVinculo[] }>}
 */
export function buscarPessoasParaVinculo(authApi, conversaId, filtro, options) {
  return authApi.get(comQuery(`${daConversa(conversaId)}/pessoas-para-vinculo`, filtro), options);
}

/**
 * Liga a conversa e o contato à pessoa. 409 se já estão ligados a outra pessoa (nada é trocado);
 * 404 se a pessoa não aparece para o leitor.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} conversaId
 * @param {string} pessoaId
 * @returns {Promise<{ conversaId: string, pessoaId: string, alterou: boolean }>}
 */
export function vincularPessoa(authApi, conversaId, pessoaId) {
  return authApi.put(`${daConversa(conversaId)}/pessoa`, { pessoaId });
}
