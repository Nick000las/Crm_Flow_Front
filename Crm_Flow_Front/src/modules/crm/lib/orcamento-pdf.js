/**
 * @file Texto e nome do arquivo do PDF do orçamento (S2-D03), puros: o botão "Baixar PDF" do
 * cartão mostra o que fazer em cada falha (404, 403, fila cheia, valores que não conferem, rede).
 */

export const TEXTOS_DO_PDF = Object.freeze({
  BOTAO: 'Baixar PDF',
  GERANDO: 'Gerando PDF…',
  PRONTO: 'PDF baixado. Confira a pasta de downloads do navegador.',
  DICA: 'O PDF leva a marca da sua empresa e os valores salvos neste orçamento.',
});

const MENSAGENS = Object.freeze({
  nao_encontrado:
    'Este orçamento não está mais disponível. Atualize a página para ver a lista atual.',
  sem_acesso:
    'Você não tem acesso ao PDF deste orçamento, ou o recurso de orçamentos foi desligado. Fale com o dono da conta.',
  ocupado: 'Há muitos PDFs sendo gerados agora. Aguarde alguns segundos e tente de novo.',
  divergente:
    'Os valores deste orçamento não conferem. Abra o orçamento, salve de novo e baixe o PDF.',
  grande: 'O PDF passou do tamanho permitido. Reduza as observações do orçamento e tente de novo.',
  rede: 'Sem conexão com o servidor. Verifique a internet e tente de novo.',
  generica: 'Não foi possível gerar o PDF. Tente de novo; se continuar, avise o suporte.',
});

const STATUS = Object.freeze({
  SEM_ACESSO: 403,
  NAO_ENCONTRADO: 404,
  CONFLITO: 409,
  MUITAS_TENTATIVAS: 429,
  INDISPONIVEL: 503,
});

/**
 * O que a tela diz quando o download falha.
 *
 * @param {{ status?: number | null, code?: string, details?: { motivo?: string } } | null | undefined} erro
 * @returns {{ mensagem: string, tentarDeNovo: boolean }}
 */
export function mensagemDoErroDoPdf(erro) {
  const status = erro?.status ?? null;
  const motivo = erro?.details?.motivo;
  const resultado = (mensagem, tentarDeNovo) => ({ mensagem, tentarDeNovo });

  if (status === STATUS.NAO_ENCONTRADO) {
    return resultado(MENSAGENS.nao_encontrado, false);
  }

  if (status === STATUS.SEM_ACESSO) {
    return resultado(MENSAGENS.sem_acesso, false);
  }

  if (status === STATUS.INDISPONIVEL || status === STATUS.MUITAS_TENTATIVAS) {
    return resultado(MENSAGENS.ocupado, true);
  }

  if (status === STATUS.CONFLITO && motivo === 'valores_divergentes') {
    return resultado(MENSAGENS.divergente, false);
  }

  if (status === STATUS.CONFLITO && motivo === 'pdf_muito_grande') {
    return resultado(MENSAGENS.grande, false);
  }

  if (status === null && erro?.code === 'NETWORK_ERROR') {
    return resultado(MENSAGENS.rede, true);
  }

  return resultado(MENSAGENS.generica, true);
}

/**
 * Nome do arquivo salvo: o do back (`Content-Disposition`) se for seguro, senão
 * `orcamento-<numero>.pdf`. Só letras, números, ponto, hífen e sublinhado.
 *
 * @param {string | null | undefined} nomeDoBack
 * @param {number} numero
 */
export function nomeDoArquivoDoPdf(nomeDoBack, numero) {
  const seguro = /^[\w.-]{1,80}\.pdf$/i.test(nomeDoBack ?? '') && !nomeDoBack?.includes('..');

  return seguro ? /** @type {string} */ (nomeDoBack) : `orcamento-${Number(numero) || 0}.pdf`;
}
