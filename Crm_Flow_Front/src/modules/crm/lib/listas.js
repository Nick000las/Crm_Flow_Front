/**
 * @file Regras de Configurações › Listas. O back valida de novo (400/409); aqui só se evita a
 * ida ao servidor com dado que ele recusaria.
 */
import { corValida } from '../../../lib/contraste.js';
import { CATEGORIAS_STATUS, TIPOS_LISTA } from '../constants.js';
import { ordenarPorIds } from './ordem.js';
import { lerProbabilidade, probabilidadeFixa, validarProbabilidade } from './probabilidade.js';

/**
 * Regras de Configurações › Listas. O back valida de novo (400/409); aqui
 * só se evita a ida ao servidor com dado que ele recusaria.
 *
 * @typedef {{
 *   id: string,
 *   key: string,
 *   label: string,
 *   color: string | null,
 *   position: number,
 *   category: string | null,
 *   ativo: boolean,
 *   usos: number,
 *   probabilidadePadrao?: number | null,
 * }} OpcaoConfigurada  `probabilidadePadrao` (FC1): só em status; `null` nas outras listas
 *
 * @typedef {Record<string, OpcaoConfigurada[]>} Listas  `GET /crm/configuracoes/listas`, por tipo
 * @typedef {{
 *   label: string,
 *   color: string,
 *   category: string,
 *   probabilidadePadrao?: string,
 * }} ValoresOpcao  estado do form; `probabilidadePadrao` só em status, vazio = o back sugere
 */

export const MENSAGENS_LISTA = Object.freeze({
  NOME: 'Informe o nome da opção',
  COR: 'Use uma cor no formato #RRGGBB',
  CATEGORIA: 'Escolha a categoria',
});

/** Só Status tem categoria (aberto/ganho/perdido). */
export const temCategoria = (tipo) => tipo === TIPOS_LISTA.STATUS;

/**
 * Etapa aberta tem probabilidade editável; ganho e perdido são fixos. Desde a S2-010 ela se edita
 * só no editor do funil (o diálogo de Listas e Funis não a mostra).
 *
 * @param {string} tipo
 * @param {ValoresOpcao} valores
 */
export const pedeProbabilidade = (tipo, valores) =>
  temCategoria(tipo) && probabilidadeFixa(valores.category) === null;

/**
 * @param {string} tipo
 * @param {OpcaoConfigurada} [opcao] ausente = criando
 * @returns {ValoresOpcao}
 */
export function valoresDaOpcao(tipo, opcao) {
  return {
    label: opcao?.label ?? '',
    color: opcao?.color ?? '',
    category: opcao?.category ?? (temCategoria(tipo) ? CATEGORIAS_STATUS.ABERTO : ''),
    ...(temCategoria(tipo) && { probabilidadePadrao: '' }),
  };
}

/** @param {string} tipo @param {ValoresOpcao} valores */
export function validarOpcao(tipo, valores) {
  const erros = {};

  if (!valores.label.trim()) {
    erros.label = MENSAGENS_LISTA.NOME;
  }

  if (valores.color && !corValida(valores.color)) {
    erros.color = MENSAGENS_LISTA.COR;
  }

  if (temCategoria(tipo) && !valores.category) {
    erros.category = MENSAGENS_LISTA.CATEGORIA;
  }

  const probabilidade = pedeProbabilidade(tipo, valores)
    ? validarProbabilidade(valores.probabilidadePadrao ?? '')
    : null;

  if (probabilidade) {
    erros.probabilidadePadrao = probabilidade;
  }

  return erros;
}

/**
 * Corpo do POST (criando) ou do PUT parcial (editando: só o que mudou; cor
 * apagada vira `color: null`). `null` = nada a enviar.
 *
 * @param {string} tipo
 * @param {ValoresOpcao} valores
 * @param {OpcaoConfigurada} [original]
 */
export function payloadDaOpcao(tipo, valores, original) {
  const label = valores.label.trim();
  // `<input type="color">` devolve minúsculas; a cor gravada pode vir em maiúsculas.
  const color = valores.color ? valores.color.toLowerCase() : null;
  const category = temCategoria(tipo) ? valores.category : undefined;

  if (!original) {
    const probabilidadePadrao = pedeProbabilidade(tipo, valores)
      ? lerProbabilidade(valores.probabilidadePadrao ?? '')
      : null;

    return {
      label,
      ...(color && { color }),
      ...(category && { category }),
      ...(probabilidadePadrao !== null && { probabilidadePadrao }),
    };
  }

  const mudancas = {
    ...(label !== original.label && { label }),
    ...(color !== (original.color?.toLowerCase() ?? null) && { color }),
    ...(category && category !== original.category && { category }),
  };

  return Object.keys(mudancas).length > 0 ? mudancas : null;
}

/**
 * Por que não dá para excluir — `null` = pode. O back responde 409 do
 * mesmo jeito; o botão já nasce desabilitado com a explicação.
 *
 * @param {OpcaoConfigurada} opcao
 */
export function motivoNaoExclui(opcao, [singular, plural] = ['lead', 'leads']) {
  if (opcao.usos <= 0) {
    return null;
  }

  const quantos =
    opcao.usos === 1 ? `1 ${singular}` : `${opcao.usos.toLocaleString('pt-BR')} ${plural}`;

  return `Em uso por ${quantos}. Desative em vez de excluir.`;
}

// ---------------------------------------------------------------------------
// Cache de `GET /crm/configuracoes/listas`

/** @param {Listas} listas @param {string} tipo @param {OpcaoConfigurada} atualizada */
export function substituirOpcao(listas, tipo, atualizada) {
  return {
    ...listas,
    [tipo]: listas[tipo].map((opcao) => (opcao.id === atualizada.id ? atualizada : opcao)),
  };
}

/** @param {Listas} listas @param {string} tipo @param {OpcaoConfigurada} nova */
export function adicionarOpcao(listas, tipo, nova) {
  return { ...listas, [tipo]: [...(listas[tipo] ?? []), nova] };
}

/** @param {Listas} listas @param {string} tipo @param {string} id */
export function removerOpcao(listas, tipo, id) {
  return { ...listas, [tipo]: listas[tipo].filter((opcao) => opcao.id !== id) };
}

/** @param {Listas} listas @param {string} tipo @param {string[]} ids */
export function reordenarLista(listas, tipo, ids) {
  return { ...listas, [tipo]: ordenarPorIds(listas[tipo], ids) };
}
