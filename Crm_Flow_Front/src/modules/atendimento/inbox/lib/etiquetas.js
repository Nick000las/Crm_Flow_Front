/**
 * @file Lógica pura das etiquetas de conversa (S2-A07, INB-20): paleta, filtro na URL (uma ou
 * várias, E/OU), opções do combobox, validação do nome e papéis. Sem React nem rede.
 */
import {
  COR_PADRAO_DA_ETIQUETA,
  LIMITES_DAS_ETIQUETAS,
  MODOS_DO_FILTRO_DE_ETIQUETAS,
  PALETA_DE_ETIQUETAS,
  PAPEIS_QUE_ETIQUETAM,
  PAPEIS_QUE_GERENCIAM_ETIQUETAS,
} from '../constants.js';
import { TEXTOS_ETIQUETAS as T } from './etiquetas-textos.js';

/**
 * Classes da cor (paleta fixa do back): fundo e borda suaves com texto legível no tema claro e
 * escuro, e o ponto cheio do seletor.
 */
const CLASSES_DAS_CORES = Object.freeze({
  cinza: {
    chip: 'border-border bg-muted text-foreground',
    ponto: 'bg-slate-500',
  },
  vermelho: {
    chip: 'border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300',
    ponto: 'bg-red-500',
  },
  laranja: {
    chip: 'border-orange-500/30 bg-orange-500/10 text-orange-700 dark:text-orange-300',
    ponto: 'bg-orange-500',
  },
  amarelo: {
    chip: 'border-amber-500/35 bg-amber-500/15 text-amber-800 dark:text-amber-300',
    ponto: 'bg-amber-500',
  },
  verde: {
    chip: 'border-green-600/30 bg-green-600/10 text-green-700 dark:text-green-300',
    ponto: 'bg-green-600',
  },
  azul: {
    chip: 'border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300',
    ponto: 'bg-blue-500',
  },
  roxo: {
    chip: 'border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-300',
    ponto: 'bg-violet-500',
  },
  rosa: {
    chip: 'border-pink-500/30 bg-pink-500/10 text-pink-700 dark:text-pink-300',
    ponto: 'bg-pink-500',
  },
});

/**
 * As classes de uma cor; chave desconhecida (paleta nova no back) cai no cinza.
 *
 * @param {string | null | undefined} cor
 */
export function classesDaCor(cor) {
  return CLASSES_DAS_CORES[cor] ?? CLASSES_DAS_CORES[COR_PADRAO_DA_ETIQUETA];
}

/** As cores da paleta com o nome em português, na ordem do seletor. */
export function coresDaPaleta() {
  return PALETA_DE_ETIQUETAS.map((cor) => ({ cor, nome: T.nomesDasCores[cor] ?? cor }));
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Os ids do `?etiquetas=` (sem repetir, só uuid; o resto é ignorado).
 *
 * @param {string | null | undefined} valor
 * @returns {string[]}
 */
export function etiquetasDaUrl(valor) {
  const ids = (valor ?? '')
    .split(',')
    .map((id) => id.trim())
    .filter((id) => UUID.test(id));

  return [...new Set(ids)];
}

/**
 * O modo do `?etiquetasModo=`: `e` só quando pedido; qualquer outro valor é `ou`.
 *
 * @param {string | null | undefined} valor
 */
export function modoDaUrl(valor) {
  return valor === MODOS_DO_FILTRO_DE_ETIQUETAS.E
    ? MODOS_DO_FILTRO_DE_ETIQUETAS.E
    : MODOS_DO_FILTRO_DE_ETIQUETAS.OU;
}

/**
 * Marca ou desmarca uma etiqueta no filtro.
 *
 * @param {string[]} atuais
 * @param {string} clicada
 */
export function alternarEtiqueta(atuais, clicada) {
  return atuais.includes(clicada) ? atuais.filter((id) => id !== clicada) : [...atuais, clicada];
}

/**
 * Os parâmetros de `GET /atendimento/conversas` do filtro: nada sem etiqueta; o modo só vale
 * (e só vai) com duas ou mais.
 *
 * @param {{ ids: string[], modo: string } | null | undefined} filtro
 * @returns {{ etiquetas?: string, etiquetasModo?: string }}
 */
export function parametrosDasEtiquetas(filtro) {
  if (!filtro?.ids?.length) {
    return {};
  }

  return filtro.ids.length > 1
    ? { etiquetas: filtro.ids.join(','), etiquetasModo: filtro.modo }
    : { etiquetas: filtro.ids[0] };
}

/**
 * Parte da chave da query: muda com as etiquetas e com o modo (que só importa com duas ou mais).
 *
 * @param {{ ids: string[], modo: string } | null | undefined} filtro
 * @returns {string | null}
 */
export function chaveDasEtiquetas(filtro) {
  if (!filtro?.ids?.length) {
    return null;
  }

  return [...filtro.ids].sort().join(',') + (filtro.ids.length > 1 ? `:${filtro.modo}` : '');
}

/**
 * Os ids do filtro que não estão entre as etiquetas ativas do catálogo (apagada de vez, desativada
 * ou link antigo). Só vale com o catálogo carregado.
 *
 * @param {string[]} ids
 * @param {{ id: string, ativa?: boolean }[] | undefined} catalogo
 */
export function idsForaDoCatalogo(ids, catalogo) {
  if (!catalogo) {
    return [];
  }

  const ativas = new Set(catalogo.filter((etiqueta) => etiqueta.ativa !== false).map((e) => e.id));

  return ids.filter((id) => !ativas.has(id));
}

/**
 * Minúsculas e sem acento: "reclamacao" acha "Reclamação".
 *
 * @param {string} texto
 */
export function normalizar(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLocaleLowerCase('pt-BR')
    .trim();
}

/**
 * As opções do combobox: etiquetas ativas que a conversa ainda não tem e que contêm a busca.
 * Quem começa com a busca vem antes.
 *
 * @param {{ id: string, nome: string, ativa?: boolean }[]} catalogo
 * @param {{ id: string }[]} postas  as etiquetas da conversa
 * @param {string} busca
 */
export function opcoesParaEtiquetar(catalogo, postas, busca) {
  const termo = normalizar(busca);
  const jaPostas = new Set(postas.map((etiqueta) => etiqueta.id));

  return catalogo
    .filter((etiqueta) => etiqueta.ativa !== false && !jaPostas.has(etiqueta.id))
    .filter((etiqueta) => normalizar(etiqueta.nome).includes(termo))
    .sort((a, b) => {
      const comeca = (e) => (normalizar(e.nome).startsWith(termo) ? 0 : 1);

      return comeca(a) - comeca(b) || a.nome.localeCompare(b.nome, 'pt-BR');
    });
}

/**
 * Por que o combobox não tem o que mostrar: sem etiqueta no catálogo, todas já postas ou a busca
 * não achou. `null` quando há opção.
 *
 * @param {{ id: string, ativa?: boolean }[]} catalogo
 * @param {{ id: string }[]} postas
 * @param {number} quantasOpcoes
 * @returns {'catalogo_vazio' | 'todas_postas' | 'sem_resultado' | null}
 */
export function motivoSemOpcoes(catalogo, postas, quantasOpcoes) {
  if (quantasOpcoes > 0) {
    return null;
  }

  const ativas = catalogo.filter((etiqueta) => etiqueta.ativa !== false);

  if (ativas.length === 0) {
    return 'catalogo_vazio';
  }

  return ativas.every((etiqueta) => postas.some((posta) => posta.id === etiqueta.id))
    ? 'todas_postas'
    : 'sem_resultado';
}

/**
 * A próxima posição do destaque no combobox com setas, circular.
 *
 * @param {number} atual  -1 sem destaque
 * @param {number} total
 * @param {'baixo' | 'cima'} sentido
 */
export function moverDestaque(atual, total, sentido) {
  if (total <= 0) {
    return -1;
  }

  if (sentido === 'baixo') {
    return atual >= total - 1 ? 0 : atual + 1;
  }

  return atual <= 0 ? total - 1 : atual - 1;
}

/**
 * O nome é válido? Devolve a mensagem de erro ou `null`. Nome repetido não diferencia maiúscula
 * (como o back) e ignora a própria etiqueta (dá para só trocar a caixa das letras).
 *
 * @param {string} nome
 * @param {{ id: string, nome: string }[]} catalogo
 * @param {string | null} [ignorarId]
 */
export function validarNomeDaEtiqueta(nome, catalogo, ignorarId = null) {
  const limpo = String(nome ?? '').trim();

  if (!limpo) {
    return T.erros.nomeVazio;
  }

  if (limpo.length > LIMITES_DAS_ETIQUETAS.NOME_MAXIMO) {
    return T.erros.nomeGrande(LIMITES_DAS_ETIQUETAS.NOME_MAXIMO);
  }

  const repetido = catalogo.some(
    (etiqueta) =>
      etiqueta.id !== ignorarId &&
      etiqueta.nome.toLocaleLowerCase('pt-BR') === limpo.toLocaleLowerCase('pt-BR'),
  );

  return repetido ? T.erros.nomeRepetido : null;
}

/**
 * Só manda o que mudou (o back recusa corpo vazio).
 *
 * @param {{ nome: string, cor: string }} valores
 * @param {{ nome: string, cor: string }} original
 * @returns {{ nome?: string, cor?: string } | null}
 */
export function mudancaDaEtiqueta(valores, original) {
  const mudanca = {};
  const nome = valores.nome.trim();

  if (nome !== original.nome) {
    mudanca.nome = nome;
  }

  if (valores.cor !== original.cor) {
    mudanca.cor = valores.cor;
  }

  return Object.keys(mudanca).length > 0 ? mudanca : null;
}

/** @param {string | undefined} role */
export const podeEtiquetar = (role) => PAPEIS_QUE_ETIQUETAM.includes(role);

/** @param {string | undefined} role */
export const podeGerenciarEtiquetas = (role) => PAPEIS_QUE_GERENCIAM_ETIQUETAS.includes(role);

/**
 * Quantas etiquetas cabem na linha da lista e quantas viram "+N".
 *
 * @param {unknown[]} etiquetas
 * @param {number} maximo
 */
export function etiquetasDaLinha(etiquetas, maximo) {
  return { visiveis: etiquetas.slice(0, maximo), resto: Math.max(0, etiquetas.length - maximo) };
}

/**
 * A conversa pode receber mais uma etiqueta?
 *
 * @param {unknown[]} postas
 */
export const cabeMaisEtiqueta = (postas) => postas.length < LIMITES_DAS_ETIQUETAS.POR_CONVERSA;

/**
 * O catálogo ainda aceita criar? (o back conta as desativadas).
 *
 * @param {number} total
 */
export const cabeNoCatalogo = (total) => total < LIMITES_DAS_ETIQUETAS.POR_TENANT;
