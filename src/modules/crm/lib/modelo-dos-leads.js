/**
 * @file Colunas da lista de leads. Os campos mudam por empresa e a pessoa escolhe quais ver: a
 * largura sai do tipo do campo e do tamanho do título, nunca do valor de um lead.
 */
import { TIPOS_CAMPO } from '../constants.js';
import { TIPO_COLUNA } from './colunas.js';

/**
 * @typedef {import('../../../lib/colunas-da-tabela.js').ModeloDaTabela} ModeloDaTabela
 * @typedef {import('../../../lib/colunas-da-tabela.js').ColunaDaTabela} ColunaDaTabela
 */

/** Nome à esquerda e menu à direita não saem da tela quando a tabela rola. */
const TITULO_FIXO = 'sticky z-10 bg-surface dark:bg-card';
const LARGURA_PADRAO = 11;
const LARGURA_POR_TIPO = Object.freeze({
  [TIPOS_CAMPO.NUMERO]: 6,
  [TIPOS_CAMPO.DATA]: 7.5,
  [TIPOS_CAMPO.BOOLEANO]: 5,
  [TIPOS_CAMPO.SELECAO]: 9,
  [TIPOS_CAMPO.SELECAO_MULTIPLA]: 13,
  [TIPOS_CAMPO.TEXTO_LONGO]: 14,
  [TIPOS_CAMPO.MONETARIO]: 8.5,
  [TIPOS_CAMPO.TELEFONE]: 9.5,
  [TIPOS_CAMPO.EMAIL]: 12,
  [TIPOS_CAMPO.URL]: 13,
  [TIPOS_CAMPO.CPF]: 9,
  [TIPOS_CAMPO.CNPJ]: 11,
  [TIPOS_CAMPO.CEP]: 6.5,
  [TIPOS_CAMPO.HORA]: 5,
  [TIPOS_CAMPO.USUARIO]: 9,
  [TIPOS_CAMPO.INTERVALO_DATAS]: 12.5,
  [TIPOS_CAMPO.ENDERECO]: 14,
  [TIPO_COLUNA.MOEDA]: 8.5,
  [TIPO_COLUNA.RESPONSAVEL]: 9,
  [TIPO_COLUNA.INSTANTE]: 7.5,
  [TIPO_COLUNA.CICLO]: 9,
  [TIPO_COLUNA.MES_ANO]: 7.5,
  [TIPO_COLUNA.DIA]: 7.5,
  [TIPO_COLUNA.INTEIRO]: 6,
});
const LARGURA_DO_NOME = 13.5;
const REM_POR_LETRA = 0.5;
const RESPIRO_DA_CELULA = 1.5;
const LARGURA_MAXIMA_PELO_TITULO = 14;
const LINHA = 'lg:[&>tbody>tr]:h-11.5';
const CARTOES = Object.freeze({ ate: 'lg', classe: 'sm:grid-cols-2', altura: 'h-21.5' });

/** @param {{ label: string, tipo: string }} coluna */
export function larguraDaColuna({ label, tipo }) {
  const peloTitulo = Math.ceil((label.length * REM_POR_LETRA + RESPIRO_DA_CELULA) * 2) / 2;

  return Math.max(
    LARGURA_POR_TIPO[tipo] ?? LARGURA_PADRAO,
    Math.min(peloTitulo, LARGURA_MAXIMA_PELO_TITULO),
  );
}

/** O que envolve os campos: a seleção, a exclusão (na lixeira) e o menu da linha. */
function emoldurar(colunas, { comSelecao, lixeira }) {
  return {
    linha: LINHA,
    // Em cartões, "Selecionar os leads desta página" vem antes deles.
    cartoes: comSelecao ? { ...CARTOES, barra: 'h-4 w-60' } : CARTOES,
    colunas: [
      ...(comSelecao
        ? [
            {
              id: ':selecao',
              rotulo: 'Selecionar',
              largura: 2.5,
              fixa: true,
              soLeitor: true,
              espera: 'caixa',
            },
          ]
        : []),
      ...colunas,
      ...(lixeira ? [{ id: ':exclusao', rotulo: 'Exclusão', largura: 12 }] : []),
      {
        id: ':acoes',
        rotulo: 'Ações',
        largura: lixeira ? 10.5 : 4.25,
        fixa: true,
        soLeitor: true,
        alinhar: 'direita',
        classe: `${TITULO_FIXO} right-0`,
        espera: 'botao',
      },
    ],
  };
}

/**
 * @param {{
 *   colunas: import('./colunas.js').Coluna[],
 *   identificador?: import('./layout.js').ItemLayout | null,
 *   comSelecao?: boolean,
 *   lixeira?: boolean,
 * }} lista
 * @returns {ModeloDaTabela}
 */
export function modeloDosLeads({ colunas, identificador = null, comSelecao, lixeira }) {
  const primeira = { largura: LARGURA_DO_NOME, classe: `${TITULO_FIXO} left-0` };

  return emoldurar(
    [
      ...(identificador ? [{ id: ':nome', rotulo: identificador.label, ...primeira }] : []),
      ...colunas.map((coluna, indice) => ({
        id: coluna.id,
        rotulo: coluna.label,
        largura: larguraDaColuna(coluna),
        ...(!identificador && indice === 0 && primeira),
      })),
    ],
    { comSelecao, lixeira },
  );
}

/** O que se guarda da última visita: só as larguras, sem título nem valor. @param {ModeloDaTabela} modelo */
export const larguraDosCampos = (modelo) =>
  modelo.colunas.filter(({ id }) => !id.startsWith(':') || id === ':nome').map((c) => c.largura);

/** Primeira visita: nome, e-mail, telefone, etapa e responsável. */
const LARGURAS_INICIAIS = [
  LARGURA_DO_NOME,
  LARGURA_POR_TIPO.email,
  LARGURA_POR_TIPO.telefone,
  LARGURA_POR_TIPO.selecao,
  LARGURA_POR_TIPO.responsavel,
];

/**
 * Enquanto os campos da empresa não chegam: as colunas da última visita, com a barra no lugar do
 * título.
 *
 * @param {unknown} larguras o que `larguraDosCampos` guardou
 * @param {{ comSelecao?: boolean, lixeira?: boolean }} lista
 * @returns {ModeloDaTabela}
 */
export function modeloLembrado(larguras, lista) {
  const validas =
    Array.isArray(larguras) &&
    larguras.length > 0 &&
    larguras.every((largura) => Number.isFinite(largura) && largura > 0);

  return emoldurar(
    (validas ? larguras : LARGURAS_INICIAIS).map((largura, indice) => ({
      id: `coluna-${indice}`,
      rotulo: null,
      largura,
    })),
    lista,
  );
}
