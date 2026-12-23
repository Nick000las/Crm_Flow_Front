/**
 * @file Colunas das tabelas da área master, usadas pela tabela, pelo esqueleto e pela vazia.
 */
import { TEXTOS_ARMAZENAMENTO as TA } from './armazenamento-textos.js';
import { TEXTOS_USO_IA_ADMIN as TU } from './uso-ia-textos.js';

/** @typedef {import('../../../lib/colunas-da-tabela.js').ModeloDaTabela} ModeloDaTabela */

const EM_CARTOES = { ate: 'md', juntos: true };

/** @type {ModeloDaTabela} */
export const MODELO_EMPRESAS = Object.freeze({
  linha: 'md:[&>tbody>tr]:h-12',
  cartoes: { ...EM_CARTOES, altura: 'h-35.5' },
  colunas: [
    { id: 'nome', rotulo: 'Nome', largura: 14 },
    { id: 'subdominio', rotulo: 'Subdomínio', largura: 12 },
    { id: 'modulos', rotulo: 'Módulos', largura: 11.5 },
    { id: 'status', rotulo: 'Status', largura: 6.5, espera: 'selo' },
  ],
});

/** @type {ModeloDaTabela} */
export const MODELO_ARMAZENAMENTO = Object.freeze({
  linha: '[&>tbody>tr]:h-11',
  colunas: [
    { id: 'empresa', rotulo: TA.colunaEmpresa, largura: 9.5 },
    { id: 'tamanho', rotulo: TA.colunaTamanho, largura: 6, alinhar: 'direita' },
    { id: 'arquivos', rotulo: TA.colunaArquivos, largura: 6, alinhar: 'direita' },
  ],
});

/** @type {ModeloDaTabela} */
export const MODELO_USO_DE_IA = Object.freeze({
  linha: 'md:[&>tbody>tr]:h-14.25',
  cartoes: { ...EM_CARTOES, altura: 'h-49' },
  colunas: [
    { id: 'empresa', rotulo: TU.colunaEmpresa, largura: 9.5 },
    { id: 'gasto', rotulo: TU.colunaGasto, largura: 6, alinhar: 'direita' },
    { id: 'teto', rotulo: TU.colunaTeto, largura: 6.5, alinhar: 'direita' },
    { id: 'percentual', rotulo: TU.colunaPercentual, largura: 4, alinhar: 'direita' },
    { id: 'situacao', rotulo: TU.colunaSituacao, largura: 10.25, espera: 'selo' },
    { id: 'acoes', rotulo: TU.colunaAcoes, largura: 8, fixa: true, alinhar: 'direita' },
  ],
});
