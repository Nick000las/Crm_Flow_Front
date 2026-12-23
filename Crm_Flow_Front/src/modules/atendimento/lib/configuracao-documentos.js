/**
 * @file Regras puras da validade e da categoria de cada documento da Base de conhecimento (S2-C05):
 * rótulos, a situação vinda do back (vigente, vencido ou arquivado) e o corpo do PUT. Sem React e
 * sem rede. Datas em AAAA-MM-DD, sem fuso.
 */

export const TEXTOS_CONFIGURACAO_DOCUMENTO = Object.freeze({
  titulo: 'Documentos e páginas',
  descricao:
    'Envie arquivos ou importe páginas do site para o bot consultar. Vencido ou arquivado, ele deixa de usar.',
  tipoArquivo: 'Arquivo',
  tipoPagina: 'Página',
  maisDe: (nome) => `Mais ações de ${nome}`,
  vazioTitulo: 'Nenhum documento na base',
  vazioDescricao: 'Envie um arquivo acima ou importe uma página do seu site.',
  validoAte: 'Válido até',
  semValidade: 'Sem data de validade',
  limparValidade: 'Tirar a data de validade',
  vencido: 'Vencido',
  vencidoAjuda: 'Venceu em {data}. O bot não usa mais este documento até você mudar a data.',
  venceEm: 'Vence em {data}.',
  vigente: 'Em uso',
  comErro: 'Com erro',
  processando: 'Processando',
  editar: 'Editar',
  fecharEdicao: 'Fechar',
  editarDe: (nome) => `Editar validade e categoria de ${nome}`,
  arquivado: 'Arquivado',
  arquivadoAjuda: 'O bot não usa este documento. Reative para ele voltar às respostas.',
  arquivar: 'Arquivar',
  reativar: 'Reativar',
  categoria: 'Categoria',
  categoriaAjuda: 'Preço vem sempre do catálogo, não daqui.',
  categorias: Object.freeze({ faq: 'Perguntas frequentes', politica: 'Política', geral: 'Geral' }),
  salvo: 'Configuração salva.',
  erroValidade: 'Escolha uma data válida ou tire a data de validade.',
  carregando: 'Carregando os documentos…',
  erroCarregarTitulo: 'Não foi possível carregar os documentos',
});

export const CATEGORIAS_DO_DOCUMENTO = Object.freeze(['faq', 'politica', 'geral']);

const DATA_ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Data AAAA-MM-DD válida no calendário (rejeita 2026-02-30). Sem fuso.
 *
 * @param {unknown} valor
 * @returns {boolean}
 */
export function dataDeCalendarioValida(valor) {
  if (typeof valor !== 'string') {
    return false;
  }

  const casa = DATA_ISO.exec(valor);

  if (!casa) {
    return false;
  }

  const [ano, mes, dia] = [Number(casa[1]), Number(casa[2]), Number(casa[3])];
  const data = new Date(Date.UTC(ano, mes - 1, dia));

  return (
    data.getUTCFullYear() === ano && data.getUTCMonth() === mes - 1 && data.getUTCDate() === dia
  );
}

/**
 * "31/12/2026" a partir de AAAA-MM-DD, sem passar por Date (sem deslocamento de fuso).
 *
 * @param {string | null | undefined} validoAte
 * @returns {string | null}
 */
export function dataParaExibir(validoAte) {
  if (!dataDeCalendarioValida(validoAte)) {
    return null;
  }

  const [ano, mes, dia] = validoAte.split('-');

  return `${dia}/${mes}/${ano}`;
}

/**
 * Situação para a tela. O back já calcula; sem ela (lista antiga), vale `vigente`.
 *
 * @param {{ situacao?: string }} documento
 * @returns {'vigente' | 'vencido' | 'arquivado'}
 */
export function situacaoDoDocumento(documento) {
  if (documento.situacao === 'arquivado' || documento.situacao === 'vencido') {
    return documento.situacao;
  }

  return 'vigente';
}

/**
 * Categoria válida; qualquer outra coisa (inclusive nula) vira `geral`, como no back.
 *
 * @param {unknown} categoria
 */
export function categoriaDoDocumento(categoria) {
  return CATEGORIAS_DO_DOCUMENTO.includes(categoria) ? categoria : 'geral';
}

/**
 * Corpo do PUT `/atendimento/conhecimento/documentos/:id`, com a validade de `valores`
 * (AAAA-MM-DD ou vazio) e o arquivamento e a categoria pedidos.
 *
 * @param {{ validoAte: string, arquivado: boolean, categoria: string }} valores
 * @returns {{ validoAte: string | null, arquivado: boolean, categoria: string }}
 */
export function corpoDaConfiguracao(valores) {
  return {
    validoAte: valores.validoAte ? valores.validoAte : null,
    arquivado: Boolean(valores.arquivado),
    categoria: categoriaDoDocumento(valores.categoria),
  };
}

/**
 * Valores iniciais do formulário de um documento.
 *
 * @param {{ validoAte?: string | null, arquivadoEm?: string | null, categoria?: string | null }} documento
 */
export function valoresIniciaisDaConfiguracao(documento) {
  return {
    validoAte: dataDeCalendarioValida(documento.validoAte) ? documento.validoAte : '',
    arquivado: Boolean(documento.arquivadoEm),
    categoria: categoriaDoDocumento(documento.categoria),
  };
}

/**
 * Texto de "vencido" com a data já formatada.
 *
 * @param {string} validoAte
 */
export function avisoDeVencido(validoAte) {
  return TEXTOS_CONFIGURACAO_DOCUMENTO.vencidoAjuda.replace(
    '{data}',
    dataParaExibir(validoAte) ?? '',
  );
}

/**
 * "Vence em 31/12/2026." para um documento vigente com data; sem data, `null`.
 *
 * @param {string | null | undefined} validoAte
 * @returns {string | null}
 */
export function avisoDeVencimento(validoAte) {
  const data = dataParaExibir(validoAte);

  return data ? TEXTOS_CONFIGURACAO_DOCUMENTO.venceEm.replace('{data}', data) : null;
}
