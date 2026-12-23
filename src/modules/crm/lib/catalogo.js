/**
 * @file Regras de Configurações › Catálogo. O back valida de novo (400/409); aqui só se evita a
 * ida ao servidor com dado que ele recusaria.
 */
import { centavosDeReais, reaisDeCentavos, textoDeCentavos } from '../../../lib/dinheiro.js';

/**
 * @typedef {{ centavos: number, aPartirDe: boolean }} PrecoDoItem
 * @typedef {{
 *   id: string,
 *   nome: string,
 *   descricao: string | null,
 *   preco: PrecoDoItem | null,
 *   ativo: boolean,
 *   criadoEm: string,
 *   atualizadoEm: string,
 * }} ItemDoCatalogo  `preco: null` = sob consulta
 * @typedef {{ itens: ItemDoCatalogo[], truncado: boolean }} RespostaCatalogo
 * @typedef {{ nome: string, descricao?: string | null, preco?: PrecoDoItem | null }} CorpoItem
 * @typedef {{ nome: string, descricao: string, preco: string, aPartirDe: boolean }} ValoresItem
 */

export const LIMITE_NOME = 120;
export const LIMITE_DESCRICAO = 2000;
export const PRECO_MAXIMO_CENTAVOS = 2147483647;

export const MENSAGENS_CATALOGO = Object.freeze({
  NOME: 'Informe o nome do item',
  NOME_LONGO: `O nome pode ter até ${LIMITE_NOME} caracteres`,
  DESCRICAO_LONGA: `A descrição pode ter até ${LIMITE_DESCRICAO} caracteres`,
  PRECO: 'Informe um valor em reais, como 150,00',
  PRECO_MAXIMO: 'O valor é alto demais',
});

export const TEXTO_SOB_CONSULTA = 'Sob consulta';

/** @param {ItemDoCatalogo | null | undefined} [item] @returns {ValoresItem} */
export function valoresDoItem(item) {
  return {
    nome: item?.nome ?? '',
    descricao: item?.descricao ?? '',
    preco: reaisDeCentavos(item?.preco?.centavos),
    aPartirDe: Boolean(item?.preco?.aPartirDe),
  };
}

/** @param {ValoresItem} valores @returns {Record<string, string>} */
export function validarItem(valores) {
  const erros = {};
  const nome = valores.nome.trim();

  if (!nome) {
    erros.nome = MENSAGENS_CATALOGO.NOME;
  } else if (nome.length > LIMITE_NOME) {
    erros.nome = MENSAGENS_CATALOGO.NOME_LONGO;
  }

  if (valores.descricao.trim().length > LIMITE_DESCRICAO) {
    erros.descricao = MENSAGENS_CATALOGO.DESCRICAO_LONGA;
  }

  if (valores.preco.trim()) {
    const preco = centavosDeReais(valores.preco);

    if ('erro' in preco) {
      erros.preco = MENSAGENS_CATALOGO.PRECO;
    } else if (preco.valor > PRECO_MAXIMO_CENTAVOS) {
      erros.preco = MENSAGENS_CATALOGO.PRECO_MAXIMO;
    }
  }

  return erros;
}

/** Preço do form → `{ centavos, aPartirDe }`; vazio = sob consulta (`null`). */
function precoDoForm(valores) {
  if (!valores.preco.trim()) {
    return null;
  }

  const { valor } = centavosDeReais(valores.preco);

  return { centavos: valor, aPartirDe: valores.aPartirDe };
}

const mesmoPreco = (a, b) =>
  a?.centavos === b?.centavos && Boolean(a?.aPartirDe) === Boolean(b?.aPartirDe);

/**
 * Corpo do POST (sem item) ou só o que mudou, para o PATCH. `null` = nada mudou. Descrição
 * vazia vira `null` (limpa); preço vazio, `null` (sob consulta).
 *
 * @param {ValoresItem} valores já validados
 * @param {ItemDoCatalogo | null} [item]
 * @returns {Partial<CorpoItem> | null}
 */
export function payloadDoItem(valores, item) {
  const nome = valores.nome.trim();
  const descricao = valores.descricao.trim() || null;
  const preco = precoDoForm(valores);

  if (!item) {
    return { nome, descricao, preco };
  }

  const corpo = {};

  if (nome !== item.nome) {
    corpo.nome = nome;
  }

  if (descricao !== (item.descricao ?? null)) {
    corpo.descricao = descricao;
  }

  if (!mesmoPreco(preco, item.preco)) {
    corpo.preco = preco;
  }

  return Object.keys(corpo).length > 0 ? corpo : null;
}

/** "R$ 150,00", "a partir de R$ 150,00" ou "Sob consulta". @param {PrecoDoItem | null | undefined} preco */
export function textoDoPreco(preco) {
  if (!preco) {
    return TEXTO_SOB_CONSULTA;
  }

  const valor = textoDeCentavos(preco.centavos);

  return preco.aPartirDe ? `a partir de ${valor}` : valor;
}

/** @param {RespostaCatalogo} resposta @param {ItemDoCatalogo} novo */
export function adicionarItem(resposta, novo) {
  return ordenarCatalogo({ ...resposta, itens: [...resposta.itens, novo] });
}

/** @param {RespostaCatalogo} resposta @param {ItemDoCatalogo} item */
export function substituirItem(resposta, item) {
  return ordenarCatalogo({
    ...resposta,
    itens: resposta.itens.map((atual) => (atual.id === item.id ? item : atual)),
  });
}

/** @param {RespostaCatalogo} resposta @param {string} id */
export function removerItem(resposta, id) {
  return { ...resposta, itens: resposta.itens.filter((atual) => atual.id !== id) };
}

/** Por nome, como o back devolve. */
function ordenarCatalogo(resposta) {
  return {
    ...resposta,
    itens: [...resposta.itens].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
  };
}
