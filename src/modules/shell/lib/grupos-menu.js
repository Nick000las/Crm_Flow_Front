/**
 * @file Regras puras dos grupos do menu lateral: quais páginas viram seções, qual grupo e qual
 * seção estão ativos, e o que fica aberto (salvo pelo usuário + grupo da tela atual).
 */
import { MAX_GRUPOS_ABERTOS } from './preferencias-menu.js';

/** Igual ao `isPageActive` do registry; injetável nos testes. */
const casaPorPadrao = (page, pathname) =>
  pathname === page.path || (page.ativoEm ?? []).some((prefixo) => pathname.startsWith(prefixo));

/**
 * Seções comuns e a página de configuração do módulo (a última do grupo).
 *
 * @param {{ pages: { configuracao?: boolean }[] }} entry
 */
export function separarPaginas(entry) {
  const secoes = entry.pages.filter((page) => !page.configuracao);
  const configuracao = entry.pages.find((page) => page.configuracao) ?? null;

  return { secoes, configuracao };
}

/** Módulo com mais de uma página vira grupo; com uma só segue como link direto. */
export function ehGrupo(entry) {
  return entry.pages.length > 1;
}

/** Texto do atalho de configuração no fim do grupo. */
export function rotuloConfigurar(entry) {
  return `Configurações do ${entry.label}`;
}

/**
 * Chave da página (seção ou configuração) que casa com a rota; uma só, a primeira.
 *
 * @param {{ pages: { key: string, path: string, ativoEm?: string[], configuracao?: boolean }[] }} entry
 * @param {string} pathname
 * @param {(page: object, pathname: string) => boolean} [casa]
 */
export function secaoAtiva(entry, pathname, casa = casaPorPadrao) {
  const { secoes, configuracao } = separarPaginas(entry);
  const ordem = configuracao ? [...secoes, configuracao] : secoes;

  return ordem.find((page) => casa(page, pathname))?.key ?? null;
}

/**
 * Chave do grupo da tela atual: o módulo agrupado cuja página casa; sem página casando, o que
 * tem a rota como prefixo.
 *
 * @param {Parameters<typeof secaoAtiva>[0][] & { key: string, path: string }[]} modules
 * @param {string} pathname
 * @param {(page: object, pathname: string) => boolean} [casa]
 * @returns {string | null}
 */
export function grupoAtivo(modules, pathname, casa = casaPorPadrao) {
  const grupos = modules.filter(ehGrupo);
  const porPagina = grupos.find((entry) => secaoAtiva(entry, pathname, casa));
  const achado = porPagina ?? grupos.find((entry) => pathname.startsWith(entry.path));

  return achado?.key ?? null;
}

/**
 * Aberto = salvo pelo usuário, ou o grupo da tela atual (a não ser que a pessoa o tenha fechado
 * de propósito nesta visita).
 *
 * @param {string} chave
 * @param {{ salvos: readonly string[], ativo: string | null, fechadoPelaPessoa: string | null }} estado
 */
export function estaAberto(chave, { salvos, ativo, fechadoPelaPessoa }) {
  if (chave === fechadoPelaPessoa) {
    return false;
  }

  return chave === ativo || salvos.includes(chave);
}

/**
 * Efeito de clicar na seta. Abrir grava a chave; fechar tira dos salvos. Fechar o grupo da tela
 * atual só vale até trocar de grupo (`fechadoPelaPessoa`), e abrir por navegação nunca grava.
 *
 * @returns {{ gruposAbertos: string[], fechadoPelaPessoa: string | null }}
 */
export function alternarGrupo(chave, estado) {
  const { salvos, ativo, fechadoPelaPessoa } = estado;

  if (estaAberto(chave, estado)) {
    return {
      gruposAbertos: salvos.filter((item) => item !== chave),
      fechadoPelaPessoa: chave === ativo ? chave : fechadoPelaPessoa,
    };
  }

  const gruposAbertos = salvos.includes(chave) ? [...salvos] : [...salvos, chave];

  return {
    gruposAbertos: gruposAbertos.slice(-MAX_GRUPOS_ABERTOS),
    fechadoPelaPessoa: fechadoPelaPessoa === chave ? null : fechadoPelaPessoa,
  };
}
