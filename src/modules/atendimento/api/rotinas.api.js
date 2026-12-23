/**
 * @file Cliente HTTP das rotinas do bot (`/atendimento/configuracao/rotinas`) e do catálogo de
 * ferramentas que elas podem usar. Só DONO com a flag `atendimento.ia`.
 */

/**
 * @typedef {{ nome: string, autonomia: 'sombra' | 'autonomo' }} FerramentaDaRotina
 * @typedef {{
 *   id: string, tipo: 'botoes' | 'lista', corpo: string, rotuloDoBotao: string | null,
 *   opcoes: { titulo: string, descricao: string | null }[],
 * }} InterativaDaRotina
 * @typedef {{
 *   chave: string, titulo: string, quandoUsar: string, passos: string, quandoTermina: string,
 *   aoTerminar: string, ferramentas: FerramentaDaRotina[], explicacao: string, ajustes: string[],
 * }} ModeloDeRotina
 * @typedef {{
 *   id: string, titulo: string, quandoUsar: string, passos: string, quandoTermina: string | null,
 *   aoTerminar: 'voltar_ao_fluxo' | 'transbordar', ferramentas: FerramentaDaRotina[],
 *   interativas?: InterativaDaRotina[], ativa: boolean, versao: number, criadaEm: string, atualizadaEm: string,
 *   atualizadoPor: { id: string, nome: string } | null, temFluxo?: boolean,
 * }} Rotina  `temFluxo`: o texto foi publicado a partir do desenho
 * @typedef {{ itens: Rotina[], limites: Record<string, number> }} ListaDeRotinas
 * @typedef {{
 *   nome: string, descricao: string, modulo: string, feature: string, acaoC2: string,
 *   reversivel: boolean, autonomiaPadrao: string, autonomiaMaxima: string,
 *   autonomia: 'desligado' | 'sombra' | 'autonomo',
 * }} FerramentaDoCatalogo
 */

const BASE = '/atendimento/configuracao/rotinas';

/** @param {string} id */
const caminhoDaRotina = (id) => `${BASE}/${encodeURIComponent(id)}`;

/**
 * Rotinas do tenant (ativas primeiro) e os limites vigentes.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<ListaDeRotinas>}
 */
export function listarRotinas(authApi, options) {
  return authApi.get(BASE, options);
}

/**
 * Ferramentas que o bot pode usar, com a autonomia que o dono liberou em cada uma. O catálogo
 * pode estar vazio.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<{ itens: FerramentaDoCatalogo[] }>}
 */
export function listarFerramentasDoBot(authApi, options) {
  return authApi.get('/atendimento/configuracao/ferramentas', options);
}

/**
 * Modelos de rotina prontos ("Recomendar produto", "Responder objeções"): só leitura. Os textos
 * moram no back; a tela só preenche o formulário com eles.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<{ itens: ModeloDeRotina[] }>}
 */
export function listarModelosDeRotina(authApi, options) {
  return authApi.get(`${BASE}/modelos`, options);
}

/**
 * 201. Nasce desativada. 400 com `fields`; 409 com `details.codigo`.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {Record<string, unknown>} corpo
 * @returns {Promise<Rotina>}
 */
export function criarRotina(authApi, corpo) {
  return authApi.post(BASE, corpo);
}

/**
 * Edita com `versao` na mensagem (409 `versao_desatualizada` se outra pessoa salvou antes).
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} id
 * @param {Record<string, unknown>} corpo
 * @returns {Promise<Rotina>}
 */
export function editarRotina(authApi, id, corpo) {
  return authApi.put(caminhoDaRotina(id), corpo);
}

/**
 * Liga ou desliga. 409 `limite_de_ativas` ao ligar além do limite.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} id
 * @param {boolean} ativa
 * @returns {Promise<Rotina>}
 */
export function definirRotinaAtiva(authApi, id, ativa) {
  return authApi.put(`${caminhoDaRotina(id)}/ativa`, { ativa });
}

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} id
 * @returns {Promise<{ id: string, removida: true }>}
 */
export function apagarRotina(authApi, id) {
  return authApi.delete(caminhoDaRotina(id));
}

/**
 * Últimas 50 mudanças, da mais recente para a mais antiga.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} id
 * @param {{ signal?: AbortSignal }} [options]
 */
export function listarVersoesDaRotina(authApi, id, options) {
  return authApi.get(`${caminhoDaRotina(id)}/versoes`, options);
}

/**
 * Prévia do que o bot recebe (lista curta e detalhe), sem gravar nada.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {Record<string, unknown>} corpo
 */
export function preverRotina(authApi, corpo) {
  return authApi.post(`${BASE}/previa`, corpo);
}
