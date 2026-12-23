/**
 * @file Regras puras das mensagens com botões ou lista da rotina (S2-A12, RESP-13): valores do
 * formulário, limites da Cloud API da Meta espelhados do back, validação que ensina, edição das
 * opções e o corpo enviado à API. A regra de verdade é a do back; aqui só se dá retorno antes.
 */
import { TEXTOS_INTERATIVAS as T } from './interativas-textos.js';

export const TIPOS_DA_INTERATIVA = Object.freeze({ BOTOES: 'botoes', LISTA: 'lista' });

/** Limites até o back responder (a lista traz os vigentes em `limites.interativas`). */
export const LIMITES_PADRAO_DAS_INTERATIVAS = Object.freeze({
  porRotina: 5,
  corpo: 1024,
  botoes: 3,
  tituloDoBotao: 20,
  itens: 10,
  tituloDoItem: 24,
  descricaoDoItem: 72,
  rotuloDaLista: 20,
});

/** @param {Partial<typeof LIMITES_PADRAO_DAS_INTERATIVAS> | undefined | null} limites */
export const limitesDasInterativas = (limites) => ({
  ...LIMITES_PADRAO_DAS_INTERATIVAS,
  ...limites,
});

/** Limite de opções e de letras do texto de cada opção para o tipo. */
export function limitesDoTipo(tipo, limites) {
  const l = limitesDasInterativas(limites);

  return tipo === TIPOS_DA_INTERATIVA.BOTOES
    ? { opcoes: l.botoes, titulo: l.tituloDoBotao }
    : { opcoes: l.itens, titulo: l.tituloDoItem };
}

/**
 * @typedef {{ titulo: string, descricao: string }} OpcaoDoFormulario
 * @typedef {{
 *   tipo: 'botoes' | 'lista', corpo: string, rotuloDoBotao: string, opcoes: OpcaoDoFormulario[],
 * }} InterativaDoFormulario
 */

/** @returns {OpcaoDoFormulario} */
export const opcaoVazia = () => ({ titulo: '', descricao: '' });

/**
 * Mensagem nova: botões começam com 2 opções; a lista, com 2 itens.
 *
 * @param {'botoes' | 'lista'} tipo
 * @returns {InterativaDoFormulario}
 */
export const interativaVazia = (tipo) => ({
  tipo,
  corpo: '',
  rotuloDoBotao: '',
  opcoes: [opcaoVazia(), opcaoVazia()],
});

/**
 * Valores do formulário a partir das mensagens do back (`interativas` da rotina ou do modelo).
 *
 * @param {unknown} lista
 * @returns {InterativaDoFormulario[]}
 */
export function valoresDasInterativas(lista) {
  if (!Array.isArray(lista)) {
    return [];
  }

  return lista.map((item) => ({
    tipo:
      item.tipo === TIPOS_DA_INTERATIVA.LISTA
        ? TIPOS_DA_INTERATIVA.LISTA
        : TIPOS_DA_INTERATIVA.BOTOES,
    corpo: item.corpo ?? '',
    rotuloDoBotao: item.rotuloDoBotao ?? '',
    opcoes: (item.opcoes ?? []).map((opcao) => ({
      titulo: opcao.titulo ?? '',
      descricao: opcao.descricao ?? '',
    })),
  }));
}

/**
 * Corpo da API: só o que o tipo usa (botão não tem descrição nem nome de botão).
 *
 * @param {InterativaDoFormulario[]} valores
 */
export function corpoDasInterativas(valores) {
  return valores.map((item) => {
    const lista = item.tipo === TIPOS_DA_INTERATIVA.LISTA;

    return {
      tipo: item.tipo,
      corpo: item.corpo.trim(),
      ...(lista && item.rotuloDoBotao.trim() ? { rotuloDoBotao: item.rotuloDoBotao.trim() } : {}),
      opcoes: item.opcoes.map((opcao) => ({
        titulo: opcao.titulo.trim(),
        ...(lista && opcao.descricao.trim() ? { descricao: opcao.descricao.trim() } : {}),
      })),
    };
  });
}

/**
 * Troca o tipo mantendo o que dá: de lista para botões, descrições somem e só as 3 primeiras
 * opções ficam; o dono vê isso na tela, então não há perda escondida.
 *
 * @param {InterativaDoFormulario} item
 * @param {'botoes' | 'lista'} tipo
 * @param {Partial<typeof LIMITES_PADRAO_DAS_INTERATIVAS>} [limites]
 * @returns {InterativaDoFormulario}
 */
export function trocarTipo(item, tipo, limites) {
  if (item.tipo === tipo) {
    return item;
  }

  if (tipo === TIPOS_DA_INTERATIVA.LISTA) {
    return { ...item, tipo };
  }

  const maximo = limitesDasInterativas(limites).botoes;

  return {
    ...item,
    tipo,
    rotuloDoBotao: '',
    opcoes: item.opcoes.slice(0, maximo).map((opcao) => ({ ...opcao, descricao: '' })),
  };
}

/**
 * Erros de uma mensagem: `corpo`, `rotuloDoBotao`, `opcoes` (geral: quantidade) e `porOpcao[i]`
 * com `titulo` e `descricao`. Vazio quando vale.
 *
 * @param {InterativaDoFormulario} item
 * @param {Partial<typeof LIMITES_PADRAO_DAS_INTERATIVAS>} [limitesDaApi]
 * @returns {{ corpo?: string, rotuloDoBotao?: string, opcoes?: string,
 *   porOpcao: Record<number, { titulo?: string, descricao?: string }> }}
 */
export function validarInterativa(item, limitesDaApi) {
  const l = limitesDasInterativas(limitesDaApi);
  const botoes = item.tipo === TIPOS_DA_INTERATIVA.BOTOES;
  const { opcoes: maximo, titulo: maximoDoTitulo } = limitesDoTipo(item.tipo, l);
  const erros = { porOpcao: {} };
  const corpo = item.corpo.trim();

  if (corpo.length === 0) {
    erros.corpo = T.erroCorpoVazio;
  } else if (corpo.length > l.corpo) {
    erros.corpo = T.erroCorpoLongo(l.corpo);
  }

  if (!botoes && item.rotuloDoBotao.trim().length > l.rotuloDaLista) {
    erros.rotuloDoBotao = T.erroRotuloLongo(l.rotuloDaLista);
  }

  if (item.opcoes.length === 0) {
    erros.opcoes = T.erroSemOpcoes(item.tipo);
  } else if (item.opcoes.length > maximo) {
    erros.opcoes = botoes ? T.erroBotoesMuitos(l.botoes) : T.erroItensMuitos(l.itens);
  }

  const vistos = new Set();

  item.opcoes.forEach((opcao, indice) => {
    const titulo = opcao.titulo.trim();
    const descricao = opcao.descricao.trim();
    const dela = {};

    if (titulo.length === 0) {
      dela.titulo = T.erroOpcaoVazia;
    } else if (titulo.length > maximoDoTitulo) {
      dela.titulo = botoes
        ? T.erroTituloBotaoLongo(maximoDoTitulo)
        : T.erroTituloItemLongo(maximoDoTitulo);
    } else if (vistos.has(titulo.toLowerCase())) {
      dela.titulo = T.erroOpcaoRepetida;
    }

    vistos.add(titulo.toLowerCase());

    if (!botoes && descricao.length > l.descricaoDoItem) {
      dela.descricao = T.erroDescricaoLonga(l.descricaoDoItem);
    }

    if (Object.keys(dela).length > 0) {
      erros.porOpcao[indice] = dela;
    }
  });

  return erros;
}

/** `true` quando `validarInterativa` achou algum erro. */
export const temErroNaInterativa = (erros) =>
  Boolean(erros.corpo || erros.rotuloDoBotao || erros.opcoes) ||
  Object.keys(erros.porOpcao).length > 0;

/**
 * Validação das mensagens da rotina para o passo: `{ interativas: texto }` (um aviso que leva ao
 * bloco) quando alguma não vale ou passou do limite de mensagens; `{}` quando vale.
 *
 * @param {InterativaDoFormulario[]} lista
 * @param {Partial<typeof LIMITES_PADRAO_DAS_INTERATIVAS>} [limitesDaApi]
 * @returns {Record<string, string>}
 */
export function validarInterativas(lista, limitesDaApi) {
  const l = limitesDasInterativas(limitesDaApi);

  if (lista.length > l.porRotina) {
    return { interativas: T.limiteDeMensagens(l.porRotina) };
  }

  return lista.some((item) => temErroNaInterativa(validarInterativa(item, l)))
    ? { interativas: T.erroNoBloco }
    : {};
}

/** Altera uma opção sem mexer nas outras. */
export function alterarOpcao(item, indice, campo, valor) {
  return {
    ...item,
    opcoes: item.opcoes.map((opcao, posicao) =>
      posicao === indice ? { ...opcao, [campo]: valor } : opcao,
    ),
  };
}

/** Acrescenta uma opção vazia, até o limite do tipo. */
export function adicionarOpcao(item, limites) {
  const { opcoes: maximo } = limitesDoTipo(item.tipo, limites);

  return item.opcoes.length >= maximo ? item : { ...item, opcoes: [...item.opcoes, opcaoVazia()] };
}

/** Tira a opção do índice. */
export function removerOpcao(item, indice) {
  return { ...item, opcoes: item.opcoes.filter((_, posicao) => posicao !== indice) };
}

/**
 * O que a prévia mostra: botões ou itens com o texto já aparado e o nome do botão da lista.
 *
 * @param {InterativaDoFormulario} item
 */
export function modeloDaPrevia(item) {
  return {
    tipo: item.tipo,
    corpo: item.corpo.trim(),
    rotuloDoBotao: item.rotuloDoBotao.trim() || T.previaSemRotulo,
    opcoes: item.opcoes.map((opcao) => ({
      titulo: opcao.titulo.trim(),
      descricao: item.tipo === TIPOS_DA_INTERATIVA.LISTA ? opcao.descricao.trim() : '',
    })),
  };
}
