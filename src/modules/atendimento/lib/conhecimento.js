/**
 * @file Regras puras da seção Base de conhecimento: descrição de cada tipo de item, validação dos
 * campos contra os limites do back, payloads e leitura dos erros por campo.
 */
import { ApiError } from '../../../services/api-error.js';
import { TIPOS_DA_BASE } from '../api/conhecimento.api.js';
import { TEXTOS_BASE } from './conhecimento-textos.js';

/**
 * @typedef {{
 *   tipo: string,
 *   textos: typeof TEXTOS_BASE.faq,
 *   campo1: string,
 *   campo2: string,
 *   limite1: number,
 *   limite2: number,
 *   temAtivo: boolean,
 *   maximoDeItens: number,
 * }} TipoDaBase
 */

/** Limites do C11, usados até a resposta do back chegar (ela traz os valores vigentes). */
const LIMITES_PADRAO = Object.freeze({
  FAQ_ITENS: 100,
  FAQ_PERGUNTA: 300,
  FAQ_RESPOSTA: 1500,
  DADOS_FIXOS_ITENS: 30,
  DADOS_FIXOS_ROTULO: 60,
  DADOS_FIXOS_VALOR: 500,
});

/**
 * @param {Partial<import('../api/conhecimento.api.js').LimitesDaBase> | undefined} limites
 * @returns {{ faq: TipoDaBase, dadosFixos: TipoDaBase }}
 */
export function tiposDaBase(limites) {
  const l = { ...LIMITES_PADRAO, ...limites };

  return {
    faq: {
      tipo: TIPOS_DA_BASE.FAQ,
      textos: TEXTOS_BASE.faq,
      campo1: 'pergunta',
      campo2: 'resposta',
      limite1: l.FAQ_PERGUNTA,
      limite2: l.FAQ_RESPOSTA,
      temAtivo: true,
      maximoDeItens: l.FAQ_ITENS,
    },
    dadosFixos: {
      tipo: TIPOS_DA_BASE.DADOS_FIXOS,
      textos: TEXTOS_BASE.dadosFixos,
      campo1: 'rotulo',
      campo2: 'valor',
      limite1: l.DADOS_FIXOS_ROTULO,
      limite2: l.DADOS_FIXOS_VALOR,
      temAtivo: false,
      maximoDeItens: l.DADOS_FIXOS_ITENS,
    },
  };
}

/**
 * @param {TipoDaBase} tipo
 * @param {import('../api/conhecimento.api.js').ItemDaFaq | import('../api/conhecimento.api.js').DadoFixo | null | undefined} item
 */
export function valoresDoItem(tipo, item) {
  return {
    campo1: item?.[tipo.campo1] ?? '',
    campo2: item?.[tipo.campo2] ?? '',
    ativo: item && 'ativo' in item ? item.ativo : true,
  };
}

/**
 * @param {TipoDaBase} tipo
 * @param {{ campo1: string, campo2: string }} valores
 * @returns {{ campo1?: string, campo2?: string }}
 */
export function validarItem(tipo, valores) {
  const erros = {};
  const campos = [
    ['campo1', tipo.textos.campo1, tipo.limite1],
    ['campo2', tipo.textos.campo2, tipo.limite2],
  ];

  for (const [chave, rotulo, limite] of campos) {
    const texto = valores[chave].trim();

    if (texto.length === 0) {
      erros[chave] = TEXTOS_BASE.erroObrigatorio(rotulo);
    } else if (valores[chave].length > limite) {
      erros[chave] = TEXTOS_BASE.erroLimite(rotulo, limite);
    }
  }

  return erros;
}

/** @param {TipoDaBase} tipo @param {{ campo1: string, campo2: string, ativo: boolean }} valores */
export function corpoDoItem(tipo, valores) {
  const corpo = {
    [tipo.campo1]: valores.campo1.trim(),
    [tipo.campo2]: valores.campo2.trim(),
  };

  if (tipo.temAtivo) {
    corpo.ativo = valores.ativo;
  }

  return corpo;
}

/** Itens que contam para o limite: FAQ inativa não conta. */
export function quantidadeQueConta(tipo, itens) {
  return tipo.temAtivo ? itens.filter((item) => item.ativo).length : itens.length;
}

/**
 * Erro do back: o campo vem em `fields` (`pergunta`, `resposta`, `rotulo`, `valor`; `faq`,
 * `dadosFixos` e `contexto` para limites de quantidade e de tamanho, mostrados como erro geral).
 *
 * @param {TipoDaBase} tipo
 * @param {unknown} error
 * @returns {{ porCampo: { campo1?: string, campo2?: string }, geral: ApiError | null }}
 */
export function erroDaBase(tipo, error) {
  if (!error) {
    return { porCampo: {}, geral: null };
  }

  const fields = error instanceof ApiError ? error.fields : {};
  const porCampo = {};
  const campo1 = fields?.[tipo.campo1]?.[0];
  const campo2 = fields?.[tipo.campo2]?.[0];

  if (campo1) {
    porCampo.campo1 = campo1;
  }

  if (campo2) {
    porCampo.campo2 = campo2;
  }

  return {
    porCampo,
    geral: Object.keys(porCampo).length > 0 ? null : /** @type {ApiError} */ (error),
  };
}
