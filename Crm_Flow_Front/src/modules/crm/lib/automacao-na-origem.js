/**
 * @file Regras puras da automação vista da origem (S2-011): "Ao ganhar, criar card em [funil de
 * Pós-venda]". O dado continua sendo do destino (`PUT …/pipelines/:destinoId` com
 * `automacao.origemId`): um destino tem uma origem só, e vários destinos podem apontar para a mesma
 * origem, o que criaria dois negócios no ganho. O back recusa o segundo ligado; aqui a tela avisa
 * antes e ensina o que fazer.
 */
import { TIPOS_PIPELINE } from '../constants.js';
import { valoresDaAutomacao } from './pipelines.js';

/**
 * @typedef {import('../api/pipelines.api.js').Pipeline} Pipeline
 */

export const ROTULO_DA_ORIGEM = 'Ao ganhar, criar negócio em';

/**
 * Funis que podem receber o card: Pós-venda ativos.
 *
 * @param {Pipeline[]} pipelines
 * @returns {Pipeline[]}
 */
export function candidatosDeDestino(pipelines) {
  return pipelines.filter((item) => item.ativo && item.tipo === TIPOS_PIPELINE.ATENDIMENTO);
}

/**
 * Funis que, ligados, já criam card quando esta origem ganha.
 *
 * @param {Pipeline[]} pipelines
 * @param {string} origemId
 * @returns {Pipeline[]}
 */
export function destinosLigadosDaOrigem(pipelines, origemId) {
  return candidatosDeDestino(pipelines).filter(
    (item) => item.automacao.ativa && item.automacao.origemId === origemId,
  );
}

/**
 * O destino que o seletor mostra ao abrir: o que já recebe desta origem, senão nenhum.
 *
 * @param {Pipeline[]} pipelines
 * @param {string} origemId
 * @returns {string} id ou ''
 */
export function destinoInicial(pipelines, origemId) {
  return destinosLigadosDaOrigem(pipelines, origemId)[0]?.id ?? '';
}

/**
 * Valores do formulário ao escolher um destino. Destino que ainda não recebe desta origem começa
 * como rascunho ligado, apontando para ela.
 *
 * @param {Pipeline} destino
 * @param {string} origemId
 */
export function valoresNaOrigem(destino, origemId) {
  const valores = valoresDaAutomacao(destino.automacao);

  if (destino.automacao.ativa && destino.automacao.origemId === origemId) {
    return valores;
  }

  return { ...valores, ativa: true, origemId };
}

/**
 * Avisos de quem fica com o quê. `substitui`: o destino hoje recebe de outro funil e passa a
 * receber só desta origem (um destino tem uma origem só). `bloqueio`: outro destino ativo já cria
 * card para esta origem; ligar este criaria dois negócios em cada venda ganha.
 *
 * @param {Pipeline[]} pipelines
 * @param {Pipeline} origem
 * @param {Pipeline} destino
 * @returns {{ substitui: string | null, bloqueio: string | null }}
 */
export function avisosDaOrigem(pipelines, origem, destino) {
  const atual = destino.automacao;
  const outraOrigem =
    atual.ativa && atual.origemId && atual.origemId !== origem.id
      ? pipelines.find((item) => item.id === atual.origemId)
      : null;
  const concorrente = destinosLigadosDaOrigem(pipelines, origem.id).find(
    (item) => item.id !== destino.id,
  );

  return {
    substitui: outraOrigem
      ? `"${destino.nome}" hoje recebe as vendas ganhas de "${outraOrigem.nome}". Ao salvar, passa a receber só de "${origem.nome}".`
      : null,
    bloqueio: concorrente
      ? `"${concorrente.nome}" já cria um negócio quando "${origem.nome}" ganha. Com os dois ligados, cada venda ganha criaria dois negócios. Desligue a automação de "${concorrente.nome}" ou escolha outro funil.`
      : null,
  };
}
