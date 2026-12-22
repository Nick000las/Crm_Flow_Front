/**
 * @file Alertas internos para a equipe (Negócio M8.3): a configuração é só do DONO; a preferência
 * do resumo diário é de cada um (DONO e OPERADOR).
 */

/**
 * @typedef {'sino' | 'email' | 'resumo'} CanalDeAlerta
 * @typedef {'urgente' | 'normal' | 'informativo'} PrioridadeDeAlerta
 * @typedef {'responsavel' | 'dono'} DestinatarioDeAlerta
 *
 * @typedef {{
 *   tipo: string,
 *   titulo: string,
 *   modulo: string,
 *   unidade: 'minutos' | 'dias' | null,
 *   tempo: { minimo: number, maximo: number, padrao: number } | null,
 *   prioridade: PrioridadeDeAlerta,
 *   destinatarios: DestinatarioDeAlerta[],
 * }} TipoDeAlerta
 *
 * @typedef {{
 *   id: string,
 *   tipo: string,
 *   padrao: boolean,
 *   tempo: number | null,
 *   prioridade: PrioridadeDeAlerta,
 *   canais: CanalDeAlerta[],
 *   canaisEscolhidos: CanalDeAlerta[] | null,
 *   destinatario: DestinatarioDeAlerta,
 *   ativo: boolean,
 *   origem: 'dono' | 'assistente',
 *   textoOriginal: string | null,
 * }} Alerta  `canais` é o que vale; `canaisEscolhidos: null` segue a prioridade
 *
 * @typedef {{ limite: number, tipos: TipoDeAlerta[], alertas: Alerta[] }} ConfigDeAlertas
 *
 * @typedef {import('@/hooks/create-auth-session').AuthApi} AuthApi
 */

const CAMINHO = '/alertas';
const CAMINHO_PREFERENCIA = `${CAMINHO}/preferencia`;

const doAlerta = (id) => `${CAMINHO}/${encodeURIComponent(id)}`;

/** @param {AuthApi} authApi @param {{ signal?: AbortSignal }} [options] @returns {Promise<ConfigDeAlertas>} */
export function listarAlertas(authApi, options) {
  return authApi.get(CAMINHO, options);
}

/** @param {AuthApi} authApi @param {Record<string, unknown>} corpo @returns {Promise<Alerta>} */
export function criarAlerta(authApi, corpo) {
  return authApi.post(CAMINHO, corpo);
}

/**
 * Só os campos que mudam, sem `tipo`. `canais: null` volta a seguir a prioridade.
 *
 * @param {AuthApi} authApi
 * @param {string} id
 * @param {Record<string, unknown>} parcial
 * @returns {Promise<Alerta>}
 */
export function editarAlerta(authApi, id, parcial) {
  return authApi.put(doAlerta(id), parcial);
}

/** @param {AuthApi} authApi @param {string} id @returns {Promise<{ id: string }>} */
export function excluirAlerta(authApi, id) {
  return authApi.delete(doAlerta(id));
}

/** @param {AuthApi} authApi @param {{ signal?: AbortSignal }} [options] @returns {Promise<{ resumoDiario: boolean }>} */
export function obterPreferencia(authApi, options) {
  return authApi.get(CAMINHO_PREFERENCIA, options);
}

/** @param {AuthApi} authApi @param {boolean} resumoDiario @returns {Promise<{ resumoDiario: boolean }>} */
export function salvarPreferencia(authApi, resumoDiario) {
  return authApi.put(CAMINHO_PREFERENCIA, { resumoDiario });
}
