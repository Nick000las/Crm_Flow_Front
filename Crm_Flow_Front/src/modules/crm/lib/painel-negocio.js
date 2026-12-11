/**
 * @file Lógica pura do painel do negócio (S2-013): o caminho da rota filha, para onde o painel
 * volta ao fechar, os campos da edição rápida da pessoa e os textos da próxima tarefa e do
 * histórico recente.
 */
import { ROTAS_CRM } from '../rotas.js';
import { estaAtrasada } from './atividades.js';
import { formatarInstante } from './formatadores.js';

/** O painel abre por cima de Negócios, em rota filha: o `?pipeline=` e a visão ficam na URL. */
export const SEGMENTO_DO_PAINEL = 'oportunidades';

/** Campos da pessoa na edição rápida: o resto fica na ficha completa. */
export const CHAVES_DA_EDICAO_RAPIDA = Object.freeze(['nome', 'telefone', 'email']);

/**
 * @param {string} oportunidadeId
 * @param {string} [search] `?pipeline=…&visao=…` da tela, com o `?`
 */
export function caminhoDoPainel(oportunidadeId, search = '') {
  return {
    pathname: `${ROTAS_CRM.NEGOCIOS}/${SEGMENTO_DO_PAINEL}/${encodeURIComponent(oportunidadeId)}`,
    search,
  };
}

/**
 * A ficha completa da pessoa por cima de Negócios, de volta ao negócio de origem (aba
 * Oportunidades, com ele em destaque).
 *
 * @param {{ leadId: string, oportunidadeId: string, search?: string, focoAoFechar?: string }} dados
 */
export function destinoDaFichaCompleta({ leadId, oportunidadeId, search = '', focoAoFechar }) {
  return {
    to: { pathname: `${ROTAS_CRM.NEGOCIOS}/leads/${encodeURIComponent(leadId)}`, search },
    state: {
      aba: 'oportunidades',
      oportunidadeId,
      ...(focoAoFechar && { focoAoFechar }),
    },
  };
}

/**
 * Só os campos de contato que a edição rápida mostra, na ordem do formulário. Campo que o papel
 * não vê não vem em `campos`, então some aqui também.
 *
 * @template {{ chave: string }} T
 * @param {T[]} campos
 * @returns {T[]}
 */
export function camposDaEdicaoRapida(campos) {
  return campos.filter((campo) => CHAVES_DA_EDICAO_RAPIDA.includes(campo.chave));
}

/**
 * @typedef {{ titulo: string, tipo: string, agendadaPara: string | null }} ProximaTarefa
 */

/**
 * "Ligar para fechar · 12/12/2026 10:00", com o aviso de atraso.
 *
 * @param {ProximaTarefa | null | undefined} tarefa
 * @param {Date} [agora]
 * @returns {{ titulo: string, quando: string, atrasada: boolean } | null}
 */
export function resumoDaTarefa(tarefa, agora = new Date()) {
  if (!tarefa) {
    return null;
  }

  return {
    titulo: tarefa.titulo,
    quando: formatarInstante(tarefa.agendadaPara) ?? 'Sem data',
    atrasada: estaAtrasada(/** @type {any} */ (tarefa), agora),
  };
}

const LIMITE_DO_HISTORICO = 5;

/**
 * Frase que diz de onde vem o histórico: do negócio, ou da pessoa quando nada ficou ligado a ele.
 *
 * @param {{ vinculado: boolean, itens: unknown[] } | null | undefined} historico
 */
export function legendaDoHistorico(historico) {
  if (!historico || historico.itens.length === 0) {
    return 'Nada registrado ainda.';
  }

  return historico.vinculado ? 'Deste negócio' : 'Da pessoa';
}

/**
 * @template T
 * @param {{ itens: T[] } | null | undefined} historico
 * @returns {T[]}
 */
export function entradasDoHistorico(historico) {
  return (historico?.itens ?? []).slice(0, LIMITE_DO_HISTORICO);
}

/**
 * O que o painel mostra de probabilidade: a efetiva (própria ou da etapa), nunca inventada. Campo
 * oculto para o papel não vem no payload: `null` esconde a linha.
 *
 * @param {{ probabilidadeEfetiva?: number | null }} oportunidade
 */
export function textoDaProbabilidade(oportunidade) {
  const valor = oportunidade.probabilidadeEfetiva;

  return typeof valor === 'number' ? `${valor}%` : null;
}
