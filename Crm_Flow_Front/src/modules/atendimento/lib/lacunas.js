/**
 * @file Regras puras da área "Perguntas sem resposta" (S2-C06): leitura da resposta do back,
 * texto das ocorrências e da última vez, ações de cada situação e a pergunta que preenche o
 * formulário da FAQ. Sem React e sem rede.
 */
import { ACOES_DA_LACUNA } from '../api/lacunas.api.js';
import { TEXTOS_LACUNAS as T } from './lacunas-textos.js';

const MS_POR_DIA = 86_400_000;
const DIAS_POR_SEMANA = 7;
const RETENCAO_PADRAO_DIAS = 90;

/** Ordem dos filtros na tela. */
export const SITUACOES_DAS_LACUNAS = Object.freeze(['aberta', 'resolvida', 'ignorada']);

/** Plural do resumo do back (`abertas`...) para cada situação. */
const CHAVE_DO_RESUMO = Object.freeze({
  aberta: 'abertas',
  resolvida: 'resolvidas',
  ignorada: 'ignoradas',
});

/**
 * @param {unknown} dados  resposta de `GET /atendimento/conhecimento/lacunas`
 * @returns {import('../api/lacunas.api.js').ListaDeLacunas}
 */
export function lerLacunas(dados) {
  const resumo = dados?.resumo ?? {};

  return {
    itens: Array.isArray(dados?.itens) ? dados.itens : [],
    resumo: {
      abertas: Number(resumo.abertas) || 0,
      ignoradas: Number(resumo.ignoradas) || 0,
      resolvidas: Number(resumo.resolvidas) || 0,
    },
    retencaoDias: Number(dados?.retencaoDias) || RETENCAO_PADRAO_DIAS,
  };
}

/**
 * Quantas perguntas há em cada situação (para o número ao lado do filtro).
 *
 * @param {{ abertas: number, ignoradas: number, resolvidas: number }} resumo
 * @param {string} situacao
 */
export const quantasNaSituacao = (resumo, situacao) => resumo[CHAVE_DO_RESUMO[situacao]] ?? 0;

/**
 * "hoje", "ontem", "há N dias" (até 30) ou a data. Data inválida: vazio.
 *
 * @param {string | null | undefined} iso
 * @param {Date} [agora]
 */
export function quandoFoi(iso, agora = new Date()) {
  const data = new Date(iso ?? '');

  if (Number.isNaN(data.getTime())) {
    return '';
  }

  const dias = Math.floor((agora.getTime() - data.getTime()) / MS_POR_DIA);

  if (dias <= 0) {
    return T.hoje;
  }

  if (dias === 1) {
    return T.ontem;
  }

  return dias <= DIAS_POR_SEMANA * 4
    ? T.haDias(dias)
    : data.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

/**
 * Os números de uma pergunta para a linha: total, janelas (só as que têm algo) e última vez.
 *
 * @param {import('../api/lacunas.api.js').LacunaDaBase} item
 * @param {Date} [agora]
 * @returns {string[]}
 */
export function detalhesDaLacuna(item, agora = new Date()) {
  const ultima = quandoFoi(item.ultimaVez, agora);

  return [
    T.vezes(item.total),
    item.nosUltimosSeteDias > 0 ? T.nosSeteDias(item.nosUltimosSeteDias) : null,
    item.nosUltimosTrintaDias > 0 ? T.nosTrintaDias(item.nosUltimosTrintaDias) : null,
    ultima ? T.ultimaVez(ultima) : null,
  ].filter(Boolean);
}

/**
 * As ações de uma pergunta, na ordem da tela. Aberta: adicionar, já respondido e ignorar. Já
 * decidida (respondida ou ignorada): só voltar para a lista.
 *
 * @param {{ situacao: string }} item
 * @returns {{ chave: 'adicionar' | 'resolver' | 'ignorar' | 'reabrir', acao: string | null }[]}
 */
export function acoesDaLacuna(item) {
  if (item.situacao === 'aberta') {
    return [
      { chave: 'adicionar', acao: null },
      { chave: 'resolver', acao: ACOES_DA_LACUNA.RESOLVER },
      { chave: 'ignorar', acao: ACOES_DA_LACUNA.IGNORAR },
    ];
  }

  return [{ chave: 'reabrir', acao: ACOES_DA_LACUNA.REABRIR }];
}

/** O aviso depois de ignorar, resolver ou reabrir. @param {string} acao */
export function avisoDaAcao(acao) {
  if (acao === ACOES_DA_LACUNA.IGNORAR) {
    return T.avisos.ignorada;
  }

  return acao === ACOES_DA_LACUNA.RESOLVER ? T.avisos.resolvida : T.avisos.reaberta;
}

/**
 * Os valores que o formulário da FAQ recebe: a pergunta já escrita (cortada no limite do campo)
 * e a resposta vazia, para o dono escrever. Nada é salvo aqui.
 *
 * @param {{ pergunta: string }} item
 * @param {number} limiteDaPergunta
 */
export function inicialDaFaq(item, limiteDaPergunta) {
  return { pergunta: String(item.pergunta ?? '').slice(0, limiteDaPergunta), resposta: '' };
}
