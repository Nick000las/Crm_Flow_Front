/**
 * @file Cliente HTTP de equipes, presença e roteamento do atendimento (S3-C01 a S3-C03): a tela do
 * dono (ligar o roteamento, limite padrão, filas e membros, limite por atendente) e a presença de
 * quem atende (disponível ou ausente).
 */

/**
 * @typedef {{ id: string, nome: string, padrao: boolean, membros: string[], semDono: number }} FilaDoPainel
 * @typedef {{
 *   usuarioId: string, nome: string, papel: string, disponivel: boolean, disponivelAgora: boolean,
 *   presencaEm: string | null, limite: number | null, limiteEfetivo: number | null,
 *   abertas: number, noLimite: boolean,
 * }} AtendenteDoPainel
 * @typedef {{
 *   ativo: boolean, limitePadrao: number | null, dentroDoHorario: boolean,
 *   filas: FilaDoPainel[], atendentes: AtendenteDoPainel[],
 *   limites: { nomeDaFila: number, filas: number, membrosPorFila: number, limiteMinimo: number, limiteMaximo: number },
 * }} PainelDoRoteamento
 * @typedef {{
 *   roteamentoAtivo: boolean, podeMarcar: boolean, disponivel: boolean, disponivelAgora: boolean,
 *   dentroDoHorario: boolean, presencaEm: string | null, abertas: number, limite: number | null,
 * }} MinhaPresenca
 */

const ROTEAMENTO = '/atendimento/roteamento';
const FILAS = '/atendimento/filas';
const PRESENCA = '/atendimento/presenca';

/**
 * DONO e MASTER (só lê).
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<PainelDoRoteamento>}
 */
export function obterPainelDoRoteamento(authApi, options) {
  return authApi.get(ROTEAMENTO, options);
}

/**
 * Só o DONO: liga ou desliga e o limite padrão (`null` = sem limite).
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ ativo: boolean, limitePadrao: number | null }} corpo
 * @returns {Promise<PainelDoRoteamento>}
 */
export function definirRoteamento(authApi, corpo) {
  return authApi.put(ROTEAMENTO, corpo);
}

/**
 * Equipe do inbox (MASTER, DONO e OPERADOR): as filas para o filtro e o vínculo do número.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<{ itens: { id: string, nome: string, padrao: boolean }[] }>}
 */
export function listarFilas(authApi, options) {
  return authApi.get(FILAS, options);
}

/**
 * Só o DONO.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ nome: string, membros: string[] }} corpo
 * @returns {Promise<PainelDoRoteamento>}
 */
export function criarFila(authApi, corpo) {
  return authApi.post(FILAS, corpo);
}

/**
 * Só o DONO: nome e/ou membros.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} filaId
 * @param {{ nome?: string, membros?: string[] }} corpo
 * @returns {Promise<PainelDoRoteamento>}
 */
export function atualizarFila(authApi, filaId, corpo) {
  return authApi.patch(`${FILAS}/${encodeURIComponent(filaId)}`, corpo);
}

/**
 * Só o DONO; a fila padrão não sai (409).
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} filaId
 * @returns {Promise<PainelDoRoteamento>}
 */
export function apagarFila(authApi, filaId) {
  return authApi.delete(`${FILAS}/${encodeURIComponent(filaId)}`);
}

/**
 * Só o DONO: o limite próprio do atendente (`null` = segue o padrão).
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} usuarioId
 * @param {number | null} limite
 * @returns {Promise<PainelDoRoteamento>}
 */
export function definirLimiteDoAtendente(authApi, usuarioId, limite) {
  return authApi.put(`/atendimento/atendentes/${encodeURIComponent(usuarioId)}/limite`, {
    limite,
  });
}

/**
 * A presença de quem está logado (MASTER, DONO e OPERADOR).
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<MinhaPresenca>}
 */
export function obterMinhaPresenca(authApi, options) {
  return authApi.get(PRESENCA, options);
}

/**
 * DONO e OPERADOR: marca disponível ou ausente.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {boolean} disponivel
 * @returns {Promise<MinhaPresenca>}
 */
export function definirMinhaPresenca(authApi, disponivel) {
  return authApi.put(PRESENCA, { disponivel });
}
