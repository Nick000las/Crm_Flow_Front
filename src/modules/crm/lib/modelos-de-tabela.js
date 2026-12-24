/**
 * @file Colunas das tabelas do CRM, usadas pela tabela, pelo esqueleto e pela vazia. As da lista de
 * leads (campos da empresa) ficam em `modelo-dos-leads.js`.
 */
import { CONTEXTO, ROTULOS_CONTEXTO } from '../constants.js';
import { COLUNAS_RESPONSAVEL } from './assertividade-textos.js';
import { CONTEXTOS } from './configuracoes-campos.js';
import { TEXTOS_PENDENCIAS_ANONIMIZACAO as TP } from './pendencias-anonimizacao-textos.js';

/**
 * @typedef {import('../../../lib/colunas-da-tabela.js').ModeloDaTabela} ModeloDaTabela
 * @typedef {import('../../../lib/colunas-da-tabela.js').ColunaDaTabela} ColunaDaTabela
 */

const numero = (id, rotulo, largura) => ({ id, rotulo, largura, alinhar: 'direita' });
const marca = (id, rotulo, largura) => ({
  id,
  rotulo,
  largura,
  alinhar: 'centro',
  espera: 'caixa',
});
const ordem = { id: 'ordem', rotulo: 'Ordem', largura: 2.5, fixa: true, soLeitor: true };
const acoes = (largura, extra = {}) => ({
  id: 'acoes',
  rotulo: 'Ações',
  largura,
  fixa: true,
  soLeitor: true,
  alinhar: 'direita',
  espera: 'botao',
  ...extra,
});

/** Largura de cada coluna da lista de negócios, por id. */
const LARGURA_NO_NEGOCIO = Object.freeze({
  titulo: 13,
  funil: 6.5,
  etapa: 8,
  valor: 8,
  responsavel: 8,
  probabilidade: 9,
  pontuacao: 7.5,
  ultimaInteracao: 9.2,
  status: 6,
});

/**
 * @param {{ id: string, rotulo: string }[]} colunas as de `colunasDaLista`
 * @returns {ModeloDaTabela}
 */
export const modeloDosNegocios = (colunas) => ({
  linha: 'sm:[&>tbody>tr]:h-14.5',
  cartoes: { ate: 'sm', altura: 'h-22', barra: 'h-9' },
  colunas: colunas.map((coluna) => ({
    ...coluna,
    largura: LARGURA_NO_NEGOCIO[coluna.id],
    ...(coluna.id === 'titulo' && {
      classe: 'sticky left-0 z-10 bg-surface dark:bg-card',
      espera: 'duas',
    }),
  })),
});

/** @type {ModeloDaTabela} */
export const MODELO_FORMULARIOS = Object.freeze({
  linha: '[&>tbody>tr]:h-14.5',
  colunas: [
    { id: 'nome', rotulo: 'Formulário', largura: 12, espera: 'duas' },
    { id: 'situacao', rotulo: 'Situação', largura: 7.5 },
    { id: 'validade', rotulo: 'Validade do link', largura: 9, desde: 'sm' },
    { id: 'atualizado', rotulo: 'Atualizado em', largura: 9, desde: 'sm' },
  ],
});

/** @type {ModeloDaTabela} */
const LARGURA_DO_CONTEXTO = Object.freeze({
  [CONTEXTO.CRIACAO]: 4.25,
  [CONTEXTO.FICHA]: 3.25,
  [CONTEXTO.TABELA]: 4,
  [CONTEXTO.FILTRO]: 4,
});

/** Células justas: com o menu do hub ao lado, as dez colunas precisam caber. */
export const MODELO_CAMPOS = Object.freeze({
  linha: '@3xl:[&_td]:px-1.5 @3xl:[&_th]:px-1.5 @3xl:[&>tbody>tr]:h-14.5',
  cartoes: { ate: 'conteiner', juntos: true, altura: 'h-33 @min-[37.25rem]:h-27' },
  colunas: [
    ordem,
    {
      id: 'campo',
      rotulo: 'Campo',
      largura: 7,
      classe: 'sticky left-0 z-10 bg-surface dark:bg-card',
    },
    { id: 'tipo', rotulo: 'Tipo', largura: 6.2, espera: 'duas' },
    ...CONTEXTOS.map((contexto) =>
      marca(contexto, ROTULOS_CONTEXTO[contexto], LARGURA_DO_CONTEXTO[contexto]),
    ),
    marca('obrigatorio', 'Obrigatório', 5.75),
    marca('sensivel', 'Sensível', 4.3),
    acoes(6.75, { classe: 'bg-surface @5xl:sticky @5xl:right-0 @5xl:z-10 dark:bg-card' }),
  ],
});

/** @type {ModeloDaTabela} */
export const MODELO_OPCOES = Object.freeze({
  linha: 'md:[&>tbody>tr]:h-13.5',
  cartoes: {
    ate: 'md',
    juntos: true,
    altura: 'h-23 pointer-coarse:h-33 pointer-coarse:sm:h-26',
  },
  colunas: [
    ordem,
    { id: 'opcao', rotulo: 'Opção', largura: 13, espera: 'selo' },
    numero('leads', 'Leads', 5),
    marca('ativa', 'Ativa', 5),
    acoes(10),
  ],
});

/**
 * @param {{ id: string, rotulo: string }[]} papeis uma coluna por papel configurável
 * @returns {ModeloDaTabela}
 */
export const modeloDasPermissoes = (papeis) => ({
  linha: 'md:[&>tbody>tr]:h-14.5',
  cartoes: { ate: 'md', juntos: true, altura: 'h-26' },
  colunas: [
    { id: 'campo', rotulo: 'Campo', largura: 14 },
    ...papeis.map((papel) => ({ ...papel, largura: 11.5, espera: 'campo' })),
  ],
});

/** @param {boolean} podeEditar @returns {ModeloDaTabela} */
export const modeloDasFaixas = (podeEditar) => ({
  linha: '@3xl:[&>tbody>tr]:h-14.5',
  cartoes: { ate: 'conteiner', juntos: true, altura: 'h-48 @xs:h-37 @lg:h-26' },
  colunas: [
    { id: 'faixa', rotulo: 'Faixa', largura: 12, espera: 'campo' },
    { id: 'de', rotulo: 'A partir de', largura: 8.5, espera: 'campo' },
    { id: 'ate', rotulo: 'Até', largura: 8.5, espera: 'campo' },
    { id: 'cor', rotulo: 'Cor', largura: 10.5, espera: 'campo' },
    ...(podeEditar ? [acoes(4.25)] : []),
  ],
});

/** @param {boolean} podeEditar @returns {ModeloDaTabela} */
export const modeloDoCatalogo = (podeEditar) => ({
  linha: '[&>tbody>tr]:h-15',
  colunas: [
    { id: 'item', rotulo: 'Item', largura: 7, espera: 'duas' },
    numero('preco', 'Preço', 7),
    {
      ...marca('ativo', podeEditar ? 'Ativo' : 'Situação', podeEditar ? 4.25 : 6),
      ...(!podeEditar && { espera: 'selo' }),
    },
    ...(podeEditar ? [acoes(4.25)] : []),
  ],
});

/** Largura de cada coluna da lista da previsão, por id. */
const LARGURA_NA_PREVISAO = Object.freeze({
  pessoa: 13,
  status: 9,
  valor: 7.5,
  probabilidade: 8.5,
  ponderado: 9,
  dataPrevista: 8.5,
  ganhaEm: 7,
  responsavel: 9,
});

/**
 * @param {{ id: string, rotulo: string, numerica: boolean }[]} colunas
 * @param {{ comSelecao?: boolean }} [opcoes]
 * @returns {ModeloDaTabela}
 */
export const modeloDaPrevisao = (colunas, { comSelecao = false } = {}) => ({
  linha: 'md:[&>tbody>tr]:h-11',
  cartoes: { ate: 'md', juntos: true, altura: 'h-44.25' },
  colunas: [
    ...(comSelecao
      ? [
          {
            id: 'selecao',
            rotulo: 'Selecionar',
            largura: 2.5,
            fixa: true,
            soLeitor: true,
            espera: 'caixa',
          },
        ]
      : []),
    ...colunas.map((coluna) => ({
      ...coluna,
      largura: LARGURA_NA_PREVISAO[coluna.id],
      alinhar: coluna.numerica ? 'direita' : undefined,
    })),
  ],
});

/**
 * @param {string} rotulo etapa ou responsável
 * @param {{ id: string, rotulo: string }[]} valores previsto e meses
 * @returns {ModeloDaTabela}
 */
export const modeloDosGrupos = (rotulo, valores) => ({
  linha: '[&>tbody>tr]:h-11',
  colunas: [
    { id: 'grupo', rotulo, largura: 12 },
    ...valores.map((valor) => numero(valor.id, valor.rotulo, 8)),
  ],
});

/** @type {ModeloDaTabela} */
export const MODELO_ASSERTIVIDADE = Object.freeze({
  linha: '[&>tbody>tr]:h-11',
  colunas: [
    { id: 'responsavel', rotulo: COLUNAS_RESPONSAVEL.responsavel, largura: 11 },
    numero('previsto', COLUNAS_RESPONSAVEL.previsto, 8),
    numero('realizado', COLUNAS_RESPONSAVEL.realizado, 8),
    numero('assertividade', COLUNAS_RESPONSAVEL.assertividade, 12),
  ],
});

/** @type {ModeloDaTabela} */
export const MODELO_PENDENCIAS = Object.freeze({
  linha: '[&>tbody>tr]:h-11',
  colunas: [
    { id: 'modulo', rotulo: TP.colunaModulo, largura: 9 },
    { id: 'desde', rotulo: TP.colunaDesde, largura: 9 },
    numero('tentativas', TP.colunaTentativas, 7),
    { id: 'proxima', rotulo: TP.colunaProximaTentativa, largura: 10.5 },
    { id: 'erro', rotulo: TP.colunaUltimoErro, largura: 12 },
  ],
});

/** @type {ModeloDaTabela} */
export const MODELO_ERROS_DA_PLANILHA = Object.freeze({
  colunas: [
    { id: 'linha', rotulo: 'Linha', largura: 4.5, fixa: true },
    { id: 'coluna', rotulo: 'Coluna', largura: 7 },
    { id: 'motivo', rotulo: 'Motivo', largura: 10 },
  ],
});

/** @type {ModeloDaTabela} */
export const MODELO_MAPEAMENTO = Object.freeze({
  colunas: [
    { id: 'coluna', rotulo: 'Coluna da planilha', largura: 9 },
    { id: 'campo', rotulo: 'Campo do CRM', largura: 13 },
    { id: 'amostras', rotulo: 'Amostras', largura: 13, desde: 'sm' },
  ],
});

/** @type {ModeloDaTabela} */
export const MODELO_MESCLAGEM = Object.freeze({
  colunas: [
    { id: 'campo', rotulo: 'Campo', largura: 5.5 },
    { id: 'a', rotulo: null, largura: 7 },
    { id: 'b', rotulo: null, largura: 7 },
  ],
});
