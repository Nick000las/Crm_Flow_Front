/**
 * @file Regras puras de exibição, ordenação e formatação das pendências de anonimização LGPD.
 */
import { TEXTOS_PENDENCIAS_ANONIMIZACAO as T } from './pendencias-anonimizacao-textos.js';

/**
 * Pendências de anonimização (B8), cartão de Privacidade (LGPD). Puro.
 *
 * Quando um módulo falha ao anonimizar, o CRM anonimiza assim mesmo e fica
 * uma pendência, que o sistema tenta de novo sozinho: não há reprocessar
 * pela tela. Lista vazia é o normal, e aí o cartão nem aparece. A pessoa
 * já está anonimizada, então não há dado pessoal aqui.
 *
 * @typedef {{
 *   id: string, pessoaId: string, modulo: string, tentativas: number,
 *   ultimoErro: string | null, proximaTentativaEm: string | null, criadaEm: string,
 * }} PendenciaAnonimizacao
 */

/** Âncora do cartão: o aviso do sino leva até ela. */
export const ANCORA_PENDENCIAS = 'pendencias-anonimizacao';

const ROTULOS_MODULO = Object.freeze({
  atendimento: T.moduloAtendimento,
  crm: T.moduloCrm,
});

/** Módulo desconhecido sai como veio. @param {string} modulo */
export const rotuloDoModulo = (modulo) => ROTULOS_MODULO[modulo] ?? modulo;

/**
 * "Erro técnico (código P1001)": o código é técnico e nunca é traduzido.
 * Sem código, `null`.
 *
 * @param {string | null | undefined} codigo
 */
export function textoDoErro(codigo) {
  const valor = typeof codigo === 'string' ? codigo.trim() : '';

  return valor ? T.erroTecnico.replace('{codigo}', valor) : null;
}

const INSTANTE = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

/** Data e hora no fuso do navegador; inválido = "—". @param {string | null | undefined} iso */
export function textoDoInstante(iso) {
  const data = typeof iso === 'string' ? new Date(iso) : null;

  return data && !Number.isNaN(data.getTime()) ? INSTANTE.format(data) : '—';
}

/** @param {unknown} lista */
export function mostraCartao(lista) {
  return Array.isArray(lista) && lista.length > 0;
}

/**
 * Linhas da tabela, na ordem da resposta, já em texto.
 *
 * @param {PendenciaAnonimizacao[] | null | undefined} lista
 */
export function linhasDasPendencias(lista) {
  return (Array.isArray(lista) ? lista : []).map((item) => ({
    key: item.id,
    modulo: rotuloDoModulo(item.modulo),
    desde: textoDoInstante(item.criadaEm),
    tentativas: Number.isFinite(item.tentativas) ? String(item.tentativas) : '—',
    proximaTentativa: textoDoInstante(item.proximaTentativaEm),
    erro: textoDoErro(item.ultimoErro) ?? T.semErro,
  }));
}
