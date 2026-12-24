/**
 * @file Colunas das tabelas do atendimento, usadas pela tabela, pelo esqueleto e pela vazia.
 */
import { TEXTOS_TEMPLATES as TT } from '../templates/lib/templates-textos.js';
import { TEXTOS_CANAIS as TC, TEXTOS_VINCULO_DO_CANAL as TV } from './canais-textos.js';
import { TEXTOS_CUSTOS as TG } from './custos-textos.js';
import { TEXTOS_METRICAS as TM } from './metricas-textos.js';
import { TEXTOS_QUALIDADE as TQ } from './qualidade-do-numero.js';
import { TEXTOS_USO_IA as TU } from './uso-ia-textos.js';

/** @typedef {import('../../../lib/colunas-da-tabela.js').ModeloDaTabela} ModeloDaTabela */

const numero = (id, rotulo, largura) => ({ id, rotulo, largura, alinhar: 'direita' });
const acoes = (rotulo) => ({
  id: 'acoes',
  rotulo,
  largura: 3.25,
  fixa: true,
  soLeitor: true,
  alinhar: 'direita',
  espera: 'botao',
});

/**
 * As colunas que esta pessoa vê vêm da permissão, não da resposta: qualidade, fila e bot chegam
 * depois dos números e não podem empurrar as outras.
 *
 * @param {{ qualidade: boolean, fila: boolean, bot: boolean }} visiveis
 * @returns {ModeloDaTabela}
 */
export const modeloDosCanais = ({ qualidade, fila, bot }) => ({
  linha: 'md:[&>tbody>tr]:h-16.5',
  cartoes: { ate: 'md', juntos: true, altura: 'h-47.5 min-[360px]:h-40.25' },
  colunas: [
    { id: 'nome', rotulo: TC.colunaNome, largura: 8.5 },
    { id: 'numero', rotulo: TC.colunaNumero, largura: 9.75 },
    { id: 'estado', rotulo: TC.colunaEstado, largura: 6, espera: 'selo' },
    ...(qualidade
      ? [{ id: 'qualidade', rotulo: TQ.colunaQualidade, largura: 9.25, espera: 'selo' }]
      : []),
    ...(fila ? [{ id: 'fila', rotulo: TV.colunaFila, largura: 9.25, espera: 'campo' }] : []),
    ...(bot ? [{ id: 'bot', rotulo: TV.colunaBot, largura: 9.75, espera: 'duas' }] : []),
    acoes(TC.colunaAcoes),
  ],
});

/** @type {ModeloDaTabela} */
export const MODELO_TEMPLATES = Object.freeze({
  linha: 'md:[&>tbody>tr]:h-14',
  cartoes: { ate: 'md', juntos: true, altura: 'h-18.5' },
  colunas: [
    { id: 'nome', rotulo: TT.colunaNome, largura: 16 },
    { id: 'canal', rotulo: TT.colunaCanal, largura: 12, desde: 'md' },
    { id: 'categoria', rotulo: TT.colunaCategoria, largura: 6, desde: 'md' },
    { id: 'status', rotulo: TT.colunaStatus, largura: 7, espera: 'selo' },
    acoes(TT.colunaAcoes),
  ],
});

/** Muitas colunas de número: com menos respiro entre elas, cabem num notebook sem rolar. */
const CELULAS_JUSTAS = '[&_td:not(:first-child)]:px-2 [&_th:not(:first-child)]:px-2';

/** @type {ModeloDaTabela} */
export const MODELO_CUSTOS = Object.freeze({
  linha: `${CELULAS_JUSTAS} md:[&>tbody>tr]:h-11`,
  cartoes: { ate: 'md', juntos: true, altura: 'h-41' },
  colunas: [
    { id: 'mes', rotulo: TG.colunaMes, largura: 9.4 },
    numero('ia', TG.colunaIa, 5.2),
    numero('marketing', TG.colunaMarketing, 5.35),
    numero('utilidade', TG.colunaUtilidade, 4.85),
    numero('autenticacao', TG.colunaAutenticacao, 6.8),
    numero('meta', TG.colunaMeta, 7.45),
    numero('total', TG.colunaTotal, 4.9),
  ],
});

/** @type {ModeloDaTabela} */
export const MODELO_MODELOS_DE_IA = Object.freeze({
  linha: `${CELULAS_JUSTAS} [&>tbody>tr]:h-11`,
  colunas: [
    { id: 'modelo', rotulo: TU.colunaModelo, largura: 9.9 },
    numero('chamadas', TU.colunaChamadas, 5.4),
    numero('entrada', TU.colunaTokensEntrada, 8.8),
    numero('saida', TU.colunaTokensSaida, 7.6),
    numero('cache', TU.colunaTokensCache, 8.1),
    numero('total', TU.colunaTotal, 4.3),
  ],
});

/** @type {ModeloDaTabela} */
export const MODELO_MOTIVOS = Object.freeze({
  linha: '[&>tbody>tr]:h-11',
  colunas: [
    { id: 'motivo', rotulo: TM.colunaMotivo, largura: 14 },
    { id: 'gatilho', rotulo: TM.colunaGatilho, largura: 12 },
    numero('conversas', TM.colunaConversas, 7),
  ],
});

/** @type {ModeloDaTabela} */
export const MODELO_POR_CANAL = Object.freeze({
  linha: 'md:[&>tbody>tr]:h-11',
  cartoes: { ate: 'md', juntos: true },
  colunas: [
    { id: 'canal', rotulo: TM.colunaCanal, largura: 14 },
    numero('conversas', TM.colunaConversas, 7),
    numero('resolvidas', TM.colunaResolvidas, 11),
    numero('transbordo', TM.colunaTransbordo, 12.5),
  ],
});

/** @param {string} rotulo dia ou hora @returns {ModeloDaTabela} */
export const modeloDoVolume = (rotulo) => ({
  linha: '[&>tbody>tr]:h-9',
  colunas: [
    { id: 'quando', rotulo, largura: 7 },
    numero('conversas', TM.serieConversas, 6.5),
    numero('mensagens', TM.serieMensagens, 7),
  ],
});
