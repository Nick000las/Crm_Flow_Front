/**
 * @file Equipe da empresa (U1): lista, convites, papel, desativar com a escolha de quem assume (U2),
 * reativar e histórico. Só o DONO; o suporte só lê.
 */

/**
 * @typedef {'ativo' | 'convidado' | 'vencido' | 'desativado'} Situacao
 *
 * @typedef {{ modulo: string, tipo: string, nome: string, total: number }} ItemEmAberto
 *   `nome` já vem no singular ou no plural
 * @typedef {{ total: number, itens: ItemEmAberto[] }} EmAberto
 *
 * @typedef {{
 *   id: string,
 *   nome: string,
 *   email: string,
 *   role: 'DONO' | 'OPERADOR',
 *   situacao: Situacao,
 *   criadoEm: string,
 *   convite: {
 *     enviadoEm: string,
 *     expiraEm: string,
 *     envio: 'pendente' | 'enviado' | 'falhou' | null,
 *     convidadoPor: { id: string, nome: string } | null,
 *   } | null,
 *   transferencia: (EmAberto & {
 *     estado: 'em_andamento' | 'com_falha' | 'concluida',
 *     pedidaEm: string,
 *     para: { id: string, nome: string } | null,
 *   }) | null,
 * }} Pessoa  em `transferencia`, `itens` é o que já foi
 *
 * @typedef {{ email: string, nome?: string, role: string }} Convite
 * @typedef {{ email: string, resultado: string, usuarioId: string | null }} ResultadoDoConvite
 *
 * @typedef {import('@/hooks/create-auth-session').AuthApi} AuthApi
 */

const CAMINHO = '/equipe';
// O máximo que a API aceita por página.
const POR_PAGINA = 100;

const daPessoa = (id) => `${CAMINHO}/${encodeURIComponent(id)}`;

/** @param {AuthApi} authApi @param {string} query @param {{ signal?: AbortSignal }} [options] */
export function listarEquipe(authApi, query, options) {
  return authApi.get(`${CAMINHO}?${query}`, options);
}

/** @param {AuthApi} authApi @param {string} query @param {{ signal?: AbortSignal }} [options] */
export function listarHistorico(authApi, query, options) {
  return authApi.get(`${CAMINHO}/historico?${query}`, options);
}

/**
 * Todas as pessoas, página por página. @param {AuthApi} authApi @param {string} situacao `''`: todas
 * @param {{ signal?: AbortSignal }} [options] @returns {Promise<Pessoa[]>}
 */
export async function listarPessoas(authApi, situacao, options) {
  const pessoas = [];
  let pagina = 1;
  let resposta;

  do {
    const query = new URLSearchParams({ page: String(pagina), perPage: String(POR_PAGINA) });

    if (situacao) {
      query.set('situacao', situacao);
    }

    resposta = await listarEquipe(authApi, query.toString(), options);
    pessoas.push(...resposta.itens);
    pagina += 1;
  } while (resposta.itens.length > 0 && pessoas.length < resposta.total);

  return pessoas;
}

/** O que está aberto com a pessoa. @param {AuthApi} authApi @param {string} id @param {{ signal?: AbortSignal }} [options] @returns {Promise<EmAberto>} */
export function verEmAberto(authApi, id, options) {
  return authApi.get(`${daPessoa(id)}/em-aberto`, options);
}

/** 200 mesmo com recusas. @param {AuthApi} authApi @param {Convite[]} convites @returns {Promise<{ resultados: ResultadoDoConvite[] }>} */
export function convidar(authApi, convites) {
  return authApi.post(`${CAMINHO}/convites`, { convites });
}

/** @param {AuthApi} authApi @param {string} id @returns {Promise<Pessoa>} */
export function reenviarConvite(authApi, id) {
  return authApi.post(`${daPessoa(id)}/convite/reenviar`);
}

/** @param {AuthApi} authApi @param {string} id @returns {Promise<{ id: string }>} */
export function cancelarConvite(authApi, id) {
  return authApi.delete(`${daPessoa(id)}/convite`);
}

/** @param {AuthApi} authApi @param {string} id @param {{ nome?: string, role?: string }} mudancas @returns {Promise<Pessoa>} */
export function editarPessoa(authApi, id, mudancas) {
  return authApi.patch(daPessoa(id), mudancas);
}

/**
 * Desativa, ou só transfere o que ficou com quem já saiu. `null`: sem responsável.
 *
 * @param {AuthApi} authApi @param {string} id @param {{ paraUsuarioId: string | null }} corpo
 * @returns {Promise<Pessoa>}
 */
export function desativarPessoa(authApi, id, corpo) {
  return authApi.post(`${daPessoa(id)}/desativar`, corpo);
}

/** @param {AuthApi} authApi @param {string} id @returns {Promise<Pessoa>} */
export function reativarPessoa(authApi, id) {
  return authApi.post(`${daPessoa(id)}/reativar`);
}
