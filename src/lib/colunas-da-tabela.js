/**
 * @file Largura das colunas de uma tabela, calculada só pela definição: esqueleto, tabela pronta e
 * tabela vazia usam a mesma conta, então nenhuma coluna muda de lugar quando os dados chegam.
 */

/**
 * @typedef {Object} ColunaDaTabela
 * @property {string} id
 * @property {string | null} [rotulo] `null`: ainda não se sabe (o esqueleto mostra uma barra)
 * @property {number} largura em rem. É o mínimo; o que sobra na tela é dividido nesta proporção
 * @property {boolean} [fixa] não cresce (seleção, ações)
 * @property {'direita' | 'centro'} [alinhar]
 * @property {boolean} [soLeitor] título só para leitor de tela
 * @property {'sm' | 'md'} [desde] a coluna só existe a partir desta largura de tela
 * @property {string} [classe] classes do título (coluna presa à esquerda, por exemplo)
 * @property {'caixa' | 'botao' | 'selo' | 'campo' | 'duas'} [espera] forma da barra no esqueleto
 */

/**
 * @typedef {Object} ModeloDaTabela
 * @property {readonly ColunaDaTabela[]} colunas
 * @property {string} [linha] altura da linha, igual no esqueleto e na tabela pronta
 * @property {{ ate: 'sm' | 'md' | 'lg' | 'conteiner', juntos?: boolean, altura?: string, classe?: string, barra?: string }} [cartoes]
 *   abaixo de `ate`, as linhas viram cartões; `juntos`, dentro de uma moldura só
 */

const ALINHAR = { direita: 'text-right', centro: 'text-center' };
const DESDE = { sm: 'hidden sm:table-cell', md: 'hidden md:table-cell' };

/** Alinhamento e visibilidade da célula, iguais no título, no esqueleto e na linha. @param {ColunaDaTabela} coluna */
export const classesDaColuna = ({ alinhar, desde }) => [ALINHAR[alinhar], DESDE[desde]];

const arredondar = (numero) => Math.round(numero * 10_000) / 10_000;
const somar = (colunas) => arredondar(colunas.reduce((soma, { largura }) => soma + largura, 0));

/**
 * O `width` de cada `<col>`, na ordem. `cqw` é a largura da caixa da tabela: a coluna nunca fica
 * menor que o mínimo (aí a tabela rola de lado) e o espaço que sobra não vai para as fixas.
 *
 * @param {readonly ColunaDaTabela[]} colunas
 * @param {{ caber?: boolean }} [opcoes] `caber`: sem mínimo, as colunas se apertam na caixa e nunca
 *   há rolagem de lado (tabela sem linhas). Com espaço sobrando, a conta é a mesma
 * @returns {string[]}
 */
export function largurasDasColunas(colunas, { caber = false } = {}) {
  const fixas = somar(colunas.filter((coluna) => coluna.fixa));
  const elasticas = somar(colunas.filter((coluna) => !coluna.fixa));

  return colunas.map(({ largura, fixa }) => {
    if (fixa) {
      return `${largura}rem`;
    }

    // O pixel a menos evita uma rolagem lateral por arredondamento.
    const parte = `calc((100cqw - ${fixas}rem - 1px) * ${arredondar(largura / elasticas)})`;

    return caber ? parte : `max(${largura}rem, ${parte})`;
  });
}
