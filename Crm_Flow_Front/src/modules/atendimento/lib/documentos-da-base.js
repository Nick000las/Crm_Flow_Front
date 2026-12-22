/**
 * @file Regras puras do envio de documentos, dos trechos e da trilha de auditoria (S3-F07). Sem
 * React e sem rede.
 */
import { dataParaExibir } from './configuracao-documentos.js';

const BYTES_POR_MB = 1024 * 1024;
const TAMANHO_PADRAO_BYTES = 10 * BYTES_POR_MB;
const EXTENSAO_ACEITA = /\.(pdf|docx|txt)$/i;

export const ARQUIVOS_ACEITOS = '.pdf,.docx,.txt';

export const TEXTOS_DOCUMENTOS = Object.freeze({
  arquivo: 'Arquivo (PDF, DOCX ou TXT)',
  validade: 'Válido até (opcional)',
  enviar: 'Enviar documento',
  enviando: 'Enviando…',
  enviado: 'Documento enviado. O processamento leva alguns instantes.',
  enviadoComErro:
    'O documento foi guardado, mas não foi processado. Use "Reprocessar" na lista abaixo.',
  semArquivo: 'Escolha um arquivo.',
  tipoRecusado: 'Envie um PDF, DOCX ou TXT.',
  grande: (mb) => `O arquivo passa de ${mb} MB.`,
  erroEnviar: 'Não foi possível enviar o documento',
  processando: 'Processando…',
  falhou: 'Não foi possível processar este documento.',
  reprocessar: 'Reprocessar',
  reprocessarDe: (nome) => `Reprocessar ${nome}`,
  erroReprocessar: 'Não foi possível reprocessar',
  trechos: 'Validade por trecho',
  trechosDe: (nome) => `Validade por trecho de ${nome}`,
  carregandoTrechos: 'Carregando os trechos…',
  erroTrechos: 'Não foi possível carregar os trechos',
  avisoReprocessar:
    'Se o documento for reprocessado (ou a página reimportada), os trechos são recriados e a validade de cada um se perde.',
  trecho: (posicao, pagina) => `Trecho ${posicao + 1}${pagina ? ` · página ${pagina}` : ''}`,
  validadeDoTrecho: (posicao) => `Válido até (trecho ${posicao + 1})`,
  semValidade: 'Sem data própria: segue a validade do documento.',
  trechoVencido: 'Vencido: o bot não usa mais este trecho.',
  limpar: 'Tirar a data',
  erroTrecho: 'Não foi possível salvar a validade do trecho',
  salvo: 'Validade do trecho salva.',
  historico: 'Histórico de mudanças',
  historicoDescricao: 'Quem mudou a validade, o arquivamento e a categoria dos documentos.',
  historicoVazio: 'Nenhuma mudança registrada.',
  carregandoHistorico: 'Carregando o histórico…',
  erroHistorico: 'Não foi possível carregar o histórico',
  maisAntigas: 'Carregar mais antigas',
  autorDesconhecido: 'Usuário removido',
  campos: Object.freeze({
    validade: 'Validade',
    arquivamento: 'Arquivamento',
    categoria: 'Categoria',
  }),
  semData: 'sem data',
});

/**
 * Problema do arquivo escolhido, ou `null` (o back confere o conteúdo).
 *
 * @param {{ name: string, size: number } | null | undefined} arquivo
 * @param {number} [maximoBytes]
 */
export function problemaNoArquivo(arquivo, maximoBytes = TAMANHO_PADRAO_BYTES) {
  if (!arquivo) {
    return TEXTOS_DOCUMENTOS.semArquivo;
  }

  if (!EXTENSAO_ACEITA.test(arquivo.name)) {
    return TEXTOS_DOCUMENTOS.tipoRecusado;
  }

  return arquivo.size > maximoBytes
    ? TEXTOS_DOCUMENTOS.grande(Math.floor(maximoBytes / BYTES_POR_MB))
    : null;
}

/** "Validade do trecho 2: sem data → 31/12/2026". */
export function descricaoDaMudanca(registro) {
  const campo = TEXTOS_DOCUMENTOS.campos[registro.campo] ?? registro.campo;
  const valor = (bruto) =>
    registro.campo === 'validade'
      ? (dataParaExibir(bruto) ?? TEXTOS_DOCUMENTOS.semData)
      : (bruto ?? '—');
  let alvo = '';

  if (registro.trechoId) {
    alvo =
      registro.posicaoDoTrecho === null
        ? ' de um trecho já recriado'
        : ` do trecho ${registro.posicaoDoTrecho + 1}`;
  }

  return `${campo}${alvo}: ${valor(registro.antes)} → ${valor(registro.depois)}`;
}
