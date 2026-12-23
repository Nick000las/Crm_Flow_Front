/**
 * @file Subseções da área Configurações do CRM (spec "Configurações e Features", tabela de
 * subseções).
 */
import { podeVer } from '../../../lib/acesso.js';
import { CRM_FEATURES, PAPEIS_GESTAO } from '../constants.js';
import { ROTAS_CRM } from '../rotas.js';

/**
 * Subseções da área Configurações do CRM (spec "Configurações e Features",
 * tabela de subseções). É a navegação interna da área — a página "Configurações"
 * em si mora no registry (`modules-registry.js`).
 *
 * Campos vale sempre (DONO/MASTER). As demais nascem atrás da flag própria
 * (rollout); `pronta: false` = ainda sem tela no front: some mesmo com a flag
 * ligada, para o MASTER não abrir uma subseção vazia ao ligar a flag cedo.
 * Papel por subseção: o Layout é de todos (cada um edita o próprio; o
 * padrão da empresa, só gestão — decidido dentro da tela), e a Duplicidade
 * todos leem (só gestão altera).
 *
 * @typedef {Object} SecaoConfiguracoes
 * @property {string} key       segmento de `/crm/configuracoes/:secao`
 * @property {string} label
 * @property {string} [feature]  omitida = sem flag
 * @property {readonly string[]} [roles]  omitido = todos os papéis
 * @property {boolean} pronta
 */

const secao = (
  key,
  label,
  feature,
  { pronta = false, roles = PAPEIS_GESTAO, algumaFeature = null } = {},
) =>
  Object.freeze({
    key,
    label,
    ...(feature && { feature }),
    ...(algumaFeature && { algumaFeature }),
    ...(roles && { roles }),
    pronta,
  });

/** @type {readonly SecaoConfiguracoes[]} */
export const SECOES_CONFIGURACOES = Object.freeze([
  secao('layout', 'Layout do lead', CRM_FEATURES.LAYOUT, { pronta: true, roles: null }),
  secao('campos', 'Campos', null, { pronta: true }),
  secao('listas', 'Listas', CRM_FEATURES.LISTAS, { pronta: true }),
  // Sem flag: a aba Oportunidades depende dela. Todos leem; alterar, só gestão.
  secao('pipelines', 'Pipelines', null, { pronta: true, roles: null }),
  secao('regras', 'Regras de campo', CRM_FEATURES.REGRAS, { pronta: true }),
  // Uma coluna por flag: OPERADOR (`crm.permissoes`) e Assistente (`crm.assistente`).
  secao('permissoes', 'Permissões por campo', null, {
    pronta: true,
    algumaFeature: [CRM_FEATURES.PERMISSOES, CRM_FEATURES.ASSISTENTE],
  }),
  secao('assistente', 'Assistente', CRM_FEATURES.ASSISTENTE, { pronta: true }),
  // Leitura para todos; alterar as regras, só gestão (decidido na tela).
  secao('duplicidade', 'Duplicidade', CRM_FEATURES.DUPLICIDADE, { pronta: true, roles: null }),
  secao('distribuicao', 'Distribuição', CRM_FEATURES.DISTRIBUICAO, { pronta: true, roles: null }),
  // Leitura para todos (o selo e a view dependem dela); alterar, só gestão.
  secao('inatividade', 'Inatividade', CRM_FEATURES.INATIVIDADE, { pronta: true, roles: null }),
  secao('pontuacao', 'Pontuação', CRM_FEATURES.SCORE, { pronta: true, roles: null }),
  // Lembretes de tarefa (Negócio M6.2): o back não tem flag própria, mas sem tarefas não há
  // lembrete. Leitura para todos; alterar, só gestão (decidido na tela).
  secao('lembretes', 'Lembretes de tarefa', CRM_FEATURES.ATIVIDADES, { pronta: true, roles: null }),
  // E-mail do lead (Negócio M6.4). Leitura para todos; trocar o endereço, só o DONO (na tela).
  secao('email', 'E-mail', CRM_FEATURES.EMAIL, { pronta: true, roles: null }),
  // Leitura para todos; alterar, só gestão (decidido na tela, como Duplicidade).
  secao('enriquecimento', 'Enriquecimento por CNPJ', CRM_FEATURES.CNPJ, {
    pronta: true,
    roles: null,
  }),
  // Leitura para todos; criar, editar e excluir, só gestão (decidido na tela).
  secao('catalogo', 'Catálogo', CRM_FEATURES.CATALOGO, { pronta: true, roles: null }),
  secao('privacidade', 'Privacidade (LGPD)', CRM_FEATURES.LGPD, { pronta: true, roles: null }),
]);

/** @param {Parameters<typeof podeVer>[1]} user */
export function secoesVisiveis(user) {
  return SECOES_CONFIGURACOES.filter((item) => item.pronta && podeVer(item, user));
}

/** @param {string} key */
export const caminhoDaSecao = (key) => `${ROTAS_CRM.CONFIGURACOES}/${encodeURIComponent(key)}`;
