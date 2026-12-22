/**
 * @file Lembretes de tarefa por e-mail (Negócio M6.2) e por WhatsApp (M6.3). A configuração não
 * tem flag: todos os papéis leem, só DONO/MASTER escrevem (OPERADOR → 403; suporte em
 * impersonação → 403 `IMPERSONACAO_ACAO_BLOQUEADA`). Só a gestão recebe `opcoes.templates` (para
 * os outros vem vazia). O histórico de envios exige `crm.atividades`.
 */
import { apiRequest } from '@/services/api';

/**
 * @typedef {{
 *   id: string,
 *   tipoAtividade: string,
 *   canal: 'email' | 'whatsapp',
 *   antecedenciaMinutos: number,
 *   assunto: string | null,
 *   texto: string | null,
 *   templateId: string | null,
 *   variaveis: Record<string, string>,
 *   ativo: boolean,
 *   origem: 'dono' | 'assistente',
 *   textoOriginal: string | null,
 *   criadoEm: string,
 *   atualizadoEm: string,
 * }} RegraLembrete  e-mail: `assunto` e `texto`; WhatsApp: `templateId` e `variaveis` (posição →
 *   `nome` | `data` | `hora` | `empresa_tenant`). `textoOriginal`: o último pedido em português feito ao assistente (M8.2)
 *
 * @typedef {{ minutos: number, label: string }} OpcaoAntecedencia
 *
 * @typedef {{
 *   id: string,
 *   canalId: string,
 *   nome: string,
 *   categoria: string,
 *   corpo: string,
 *   posicoes: number[],
 *   posicoesComCampo: number[],
 * }} TemplateDeLembrete  aprovado, de categoria aceita e de canal ativo; `corpo` com `{{1}}`…;
 *   a posição em `posicoesComCampo` já vem ligada a um campo da pessoa (mapear é opcional)
 *
 * @typedef {{
 *   emailResposta: string | null,
 *   regras: RegraLembrete[],
 *   opcoes: {
 *     canais: { key: string, label: string }[],
 *     antecedencias: OpcaoAntecedencia[],
 *     variaveis: string[],
 *     templates: TemplateDeLembrete[],
 *     valoresDeVariavel: string[],
 *   },
 * }} ConfigLembretes
 *
 * @typedef {{
 *   id: string,
 *   regraId: string | null,
 *   canal: string,
 *   antecedenciaMinutos: number,
 *   agendadaPara: string,
 *   destinatario: string | null,
 *   estado: 'enviado' | 'enviando' | 'ignorado' | 'falhou',
 *   motivo: string | null,
 *   enviadoEm: string | null,
 *   criadoEm: string,
 * }} EnvioLembrete  `regraId` vira `null` quando a regra é excluída
 */

const CONFIG = '/crm/configuracoes/lembretes';
const REGRAS = `${CONFIG}/regras`;
const daRegra = (id) => `${REGRAS}/${encodeURIComponent(id)}`;

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<ConfigLembretes>}
 */
export function obterConfigLembretes(authApi, options) {
  return authApi.get(CONFIG, options);
}

/**
 * `null` apaga. Com regras ativas, os envios passam a falhar com `sem_email_resposta`.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string | null} emailResposta
 * @returns {Promise<{ emailResposta: string | null }>}
 */
export function salvarEmailResposta(authApi, emailResposta) {
  return authApi.put(CONFIG, { emailResposta });
}

/**
 * 400 em `tipoAtividade` (inexistente, desativado ou 4ª regra do tipo) e em `ativo` (sem e-mail
 * para respostas).
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {Omit<RegraLembrete, 'id' | 'origem' | 'textoOriginal' | 'criadoEm' | 'atualizadoEm'> & { textoOriginal?: string }} corpo `textoOriginal` só quando vem do assistente
 * @returns {Promise<RegraLembrete>}
 */
export function criarRegraLembrete(authApi, corpo) {
  return authApi.post(REGRAS, corpo);
}

/**
 * Parcial. O canal não muda.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} id
 * @param {Partial<Pick<RegraLembrete, 'tipoAtividade' | 'antecedenciaMinutos' | 'assunto' | 'texto' | 'ativo'>> & { textoOriginal?: string }} parcial
 * @returns {Promise<RegraLembrete>}
 */
export function editarRegraLembrete(authApi, id, parcial) {
  return authApi.put(daRegra(id), parcial);
}

/**
 * O histórico dos envios continua.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} id
 */
export function removerRegraLembrete(authApi, id) {
  return authApi.delete(daRegra(id));
}

/**
 * Do mais novo para o mais antigo. 404 para quem não vê a pessoa.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} leadId
 * @param {string} atividadeId
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<EnvioLembrete[]>}
 */
export function listarEnviosDaAtividade(authApi, leadId, atividadeId, options) {
  const caminho = ['/crm/leads', leadId, 'atividades', atividadeId, 'lembretes']
    .map((parte, indice) => (indice === 0 ? parte : encodeURIComponent(parte)))
    .join('/');

  return authApi.get(caminho, options);
}

/**
 * Link do e-mail de lembrete, sem login nem cookie. 200 `{ descadastrado: true }` sempre, mesmo com
 * token inválido. Só marca o opt-out de e-mail (o de marketing não muda).
 *
 * @param {string} token
 * @returns {Promise<{ descadastrado: true }>}
 */
export function descadastrarLembretes(token) {
  return apiRequest('/public/crm/lembretes/descadastro', {
    credentials: 'omit',
    method: 'POST',
    json: { token },
  });
}
