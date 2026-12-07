/**
 * @file Cliente HTTP dos templates do WhatsApp (S1-F01 a F03): rascunho, edição, exclusão, envio à
 * Meta e campos do CRM que podem virar variável. Só DONO e MASTER.
 */

/**
 * @typedef {{ posicao: number, exemplo: string, campo?: string | null }} VariavelDoTemplate
 * @typedef {{ tipo: 'resposta_rapida' | 'url' | 'telefone', texto: string, url?: string | null,
 *   telefone?: string | null, exemplo?: string | null }} BotaoDoTemplate
 * @typedef {{
 *   id: string, canalId: string, nome: string, idioma: string, categoria: string,
 *   cabecalho: string | null, corpo: string, rodape: string | null,
 *   variaveis: VariavelDoTemplate[], botoes: BotaoDoTemplate[],
 *   estado: 'rascunho' | 'em_aprovacao' | 'aprovado' | 'rejeitado' | 'pausado' | 'desativado',
 *   motivoRejeicao: string | null, metaTemplateId: string | null, atualizadoEm: string,
 * }} Template
 * @typedef {{ chave: string, rotulo: string, tipo: string }} CampoDoTemplate
 */

const BASE = '/atendimento/templates';
const urlDo = (id) => `${BASE}/${encodeURIComponent(id)}`;

/** @returns {Promise<Template[]>} */
export function listarTemplates(authApi, options) {
  return authApi.get(BASE, options);
}

/** @returns {Promise<CampoDoTemplate[]>} */
export function listarCamposDoTemplate(authApi, options) {
  return authApi.get(`${BASE}/campos`, options);
}

/** 201. 409 em `fields.nome` (nome e idioma repetidos no canal). @returns {Promise<Template>} */
export function criarTemplate(authApi, corpo) {
  return authApi.post(BASE, corpo);
}

/** Só rascunho ou rejeitado; não troca o canal. @returns {Promise<Template>} */
export function atualizarTemplate(authApi, id, corpo) {
  return authApi.put(urlDo(id), corpo);
}

export function excluirTemplate(authApi, id) {
  return authApi.delete(urlDo(id));
}

/**
 * 400 com `fields` (regras da Meta) ou com o motivo da recusa; 503 com a Meta fora.
 *
 * @returns {Promise<Template>}
 */
export function enviarTemplateParaAprovacao(authApi, id) {
  return authApi.post(`${urlDo(id)}/enviar`);
}
