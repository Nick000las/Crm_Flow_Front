/**
 * @file Subseções da área Configurações do CRM (spec "Configurações e Features", tabela de
 * subseções).
 */
import { podeVer } from '../../../lib/acesso.js';
import { ROLES } from '../../../lib/roles.js';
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
 * Papel por subseção: só aparece para quem pode alterar, com duas exceções de
 * consulta. O OPERADOR vê o Layout (cada um edita o próprio; o padrão da empresa,
 * só gestão) e, sem controles de edição, Funis e Catálogo — decidido dentro da tela.
 * A leitura na API continua aberta para as telas de trabalho.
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
  // Sem flag: a aba Oportunidades depende dela.
  secao('pipelines', 'Funis', null, { pronta: true, roles: null }),
  secao('regras', 'Regras de campo', CRM_FEATURES.REGRAS, { pronta: true }),
  // Uma coluna por flag: OPERADOR (`crm.permissoes`) e Assistente (`crm.assistente`).
  secao('permissoes', 'Permissões por campo', null, {
    pronta: true,
    algumaFeature: [CRM_FEATURES.PERMISSOES, CRM_FEATURES.ASSISTENTE],
  }),
  secao('assistente', 'Assistente', CRM_FEATURES.ASSISTENTE, { pronta: true }),
  secao('duplicidade', 'Duplicidade', CRM_FEATURES.DUPLICIDADE, { pronta: true }),
  secao('distribuicao', 'Distribuição', CRM_FEATURES.DISTRIBUICAO, { pronta: true }),
  secao('pontuacao', 'Perfil', CRM_FEATURES.SCORE, { pronta: true }),
  secao('enriquecimento', 'Enriquecimento por CNPJ', CRM_FEATURES.CNPJ, { pronta: true }),
  secao('catalogo', 'Catálogo', CRM_FEATURES.CATALOGO, { pronta: true, roles: null }),
  secao('privacidade', 'Privacidade (LGPD)', CRM_FEATURES.LGPD, { pronta: true }),
  // Logo do PDF do orçamento (VEN-05): só o DONO vê e altera.
  secao('marca', 'Marca do orçamento', null, { pronta: true, roles: [ROLES.DONO] }),
]);

/** @param {Parameters<typeof podeVer>[1]} user */
export function secoesVisiveis(user) {
  return SECOES_CONFIGURACOES.filter((item) => item.pronta && podeVer(item, user));
}

/** @param {string} key */
export const caminhoDaSecao = (key) => `${ROTAS_CRM.CONFIGURACOES}/${encodeURIComponent(key)}`;
