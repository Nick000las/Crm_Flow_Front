/**
 * @file Regras puras do painel lateral da conversa (S2-E03, INB-04): quem vê, quais blocos,
 * telefone formatado, valor, rótulo do orçamento mais recente, a preferência de abrir ou fechar
 * e se a tela é larga o bastante para o painel ficar ao lado da conversa.
 */
import { podeVer } from '../../../../lib/acesso.js';
import { textoDeCentavos } from '../../../../lib/dinheiro.js';
import { formatarMoeda, formatarTelefone } from '../../../crm/lib/formatadores.js';
import { SITUACOES } from '../../../crm/lib/orcamento.js';
import { MODULO_CRM, PAPEIS_DO_ENVIO } from '../constants.js';

/** Largura (px) a partir da qual o painel fica ao lado da conversa; abaixo, vira gaveta. */
export const LARGURA_DO_PAINEL_FIXO_PX = 1536;

/** Chave da preferência de abrir o painel nas telas largas (`localStorage`). */
export const CHAVE_DA_PREFERENCIA_DO_PAINEL = 'flow:inbox:painel-lateral';

/** Quantas oportunidades abertas o painel lista antes de mandar para a ficha. */
export const OPORTUNIDADES_NO_PAINEL = 5;

/** Quantos agendamentos próximos o painel lista antes de mandar para a ficha. */
export const AGENDAMENTOS_NO_PAINEL = 3;

/**
 * Os blocos que dependem do CRM (oportunidades) só aparecem com o módulo contratado e a pessoa
 * ligada à conversa.
 *
 * @param {{ pessoa?: { id: string } | null } | null | undefined} conversa
 * @param {Parameters<typeof podeVer>[1]} user
 */
export function blocosDoCrm(conversa, user) {
  return Boolean(conversa?.pessoa?.id) && podeVer({ moduleKey: MODULO_CRM }, user);
}

/**
 * Telefone para a tela, com a mesma máscara do CRM ("(11) 99999-0000"); sem telefone, `null`.
 *
 * @param {string | null | undefined} telefone
 */
export function telefoneDoPainel(telefone) {
  return formatarTelefone(telefone);
}

/**
 * "R$ 1.500,00", ou `null` sem valor.
 *
 * @param {{ valor: number | null } | null | undefined} oportunidade
 */
export function valorDoNegocio(oportunidade) {
  return oportunidade?.valor === null || oportunidade?.valor === undefined
    ? null
    : formatarMoeda(oportunidade.valor);
}

/**
 * A linha do orçamento mais recente: "#2 · Enviado · R$ 50,00"; `null` sem orçamento.
 *
 * @param {{ numero: number, situacao: string, totalCentavos: number } | null | undefined} orcamento
 */
export function linhaDoOrcamento(orcamento) {
  if (!orcamento) {
    return null;
  }

  const situacao = SITUACOES[orcamento.situacao]?.rotulo ?? orcamento.situacao;

  return `#${orcamento.numero} · ${situacao} · ${textoDeCentavos(orcamento.totalCentavos)}`;
}

/** Link do painel do negócio (rota filha de Negócios). @param {string} oportunidadeId */
export const caminhoDoNegocio = (oportunidadeId) =>
  `/crm/negocios/oportunidades/${encodeURIComponent(oportunidadeId)}`;

/**
 * Quantas oportunidades abertas ficam de fora da lista do painel.
 *
 * @param {{ total: number, oportunidades: unknown[] }} resumo
 * @param {number} [limite]
 */
export function extrasDoResumo(resumo, limite = OPORTUNIDADES_NO_PAINEL) {
  return Math.max(0, resumo.total - Math.min(resumo.oportunidades.length, limite));
}

/**
 * O painel fica aberto ao lado da conversa nas telas largas? A preferência salva manda; sem ela,
 * abre (a tela larga tem espaço).
 *
 * @param {unknown} preferencia
 */
export const painelAbertoPorPadrao = (preferencia) => preferencia !== false;

/**
 * Quem edita a pessoa pelo painel: DONO e OPERADOR, com o CRM contratado e a pessoa ligada. O MASTER
 * só lê. O back confere de novo (`PUT /crm/leads/:id`).
 *
 * @param {{ pessoa?: { id: string } | null } | null | undefined} conversa
 * @param {Parameters<typeof podeVer>[1] & { role?: string }} user
 */
export function podeEditarPessoa(conversa, user) {
  return blocosDoCrm(conversa, user) && PAPEIS_DO_ENVIO.includes(user?.role);
}

/**
 * O envio de anamnese mais recente da conversa (a lista do back vem do mais novo para o mais
 * antigo, mas não confiamos na ordem): o que o painel destaca. `null` sem envios.
 *
 * @param {{ enviadaEm?: string | null }[] | null | undefined} envios
 */
export function ultimoEnvioDeAnamnese(envios) {
  if (!Array.isArray(envios) || envios.length === 0) {
    return null;
  }

  const tempo = (envio) => Date.parse(envio.enviadaEm ?? '') || 0;

  return envios.reduce((maisNovo, envio) => (tempo(envio) > tempo(maisNovo) ? envio : maisNovo));
}
