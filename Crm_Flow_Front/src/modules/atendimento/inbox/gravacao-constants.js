/**
 * @file Constantes da gravação de áudio pelo navegador (S2-G06): formatos que o WhatsApp aceita,
 * limites de duração e os estados da gravação. O back revalida tipo (pelos bytes) e tamanho.
 */

/** Só com conversão: o WhatsApp recusa WebM. */
export const MIME_A_CONVERTER = 'audio/webm;codecs=opus';

/**
 * `MediaRecorder` na ordem de preferência. Primeiro os formatos que o WhatsApp oficial aceita
 * (`LIMITES_DO_WHATSAPP.mimesSaida.audio`): OGG/Opus (Firefox) e MP4/AAC (Safari e Chrome 126+).
 * WebM/Opus (Chrome antigo) é o último recurso: a Meta recusa, então a gravação é convertida para
 * OGG antes de virar anexo (`lib/webm-para-ogg.js`, S3-F09).
 */
export const MIMES_DE_GRAVACAO = Object.freeze([
  'audio/ogg;codecs=opus',
  'audio/mp4;codecs=mp4a.40.2',
  'audio/mp4',
  MIME_A_CONVERTER,
]);

/** Extensão do arquivo gravado por MIME normalizado (o back confere a extensão com o tipo). */
export const EXTENSAO_DA_GRAVACAO = Object.freeze({
  'audio/ogg': 'ogg',
  'audio/mp4': 'm4a',
});

/** Duração mínima (descarta toque acidental) e máxima da gravação, em segundos. */
export const DURACAO_MINIMA_S = 1;
export const DURACAO_MAXIMA_S = 300;

/** Avisa que o limite está perto quando faltam estes segundos. */
export const AVISO_DO_LIMITE_S = 30;

/** De quanto em quanto o cronômetro confere o relógio. */
export const INTERVALO_DO_CRONOMETRO_MS = 250;

/** Estados da gravação. */
export const ESTADOS_DA_GRAVACAO = Object.freeze({
  OCIOSO: 'ocioso',
  PEDINDO: 'pedindo',
  GRAVANDO: 'gravando',
  ERRO: 'erro',
});

/** Eventos da máquina de estados. */
export const EVENTOS_DA_GRAVACAO = Object.freeze({
  INICIAR: 'iniciar',
  PERMITIDO: 'permitido',
  TEMPO: 'tempo',
  FINALIZAR: 'finalizar',
  CANCELAR: 'cancelar',
  FALHAR: 'falhar',
});

/** Motivos de erro da gravação (chaves de `TEXTOS_GRAVACAO.erros`). */
export const ERROS_DA_GRAVACAO = Object.freeze({
  SEM_SUPORTE: 'sem_suporte',
  SEM_FORMATO: 'sem_formato',
  RECUSADO: 'recusado',
  SEM_MICROFONE: 'sem_microfone',
  OCUPADO: 'ocupado',
  CURTA: 'curta',
  FALHOU: 'falhou',
});
