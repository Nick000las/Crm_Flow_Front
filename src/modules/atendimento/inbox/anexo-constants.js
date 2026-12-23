/**
 * @file Constantes do anexo de mídia do inbox (S1-E04-front, INB-09): tipos e limites do canal
 * WhatsApp espelhados do back (`LIMITES_DO_WHATSAPP` e `MIDIAS_DO_UPLOAD`) e o tempo da URL da
 * mídia recebida. Mudar um lado é mudar o outro; o back sempre revalida.
 */

const MB = 1024 * 1024;

/** `mensagem.midia` das mídias que o atendente sobe pelo inbox (vídeo fica fora). */
export const MIDIAS_DO_ANEXO = Object.freeze({
  IMAGEM: 'imagem',
  AUDIO: 'audio',
  DOCUMENTO: 'documento',
});

/** `limites.mimesSaida` do WhatsApp oficial para as mídias acima. */
export const MIMES_DO_ANEXO = Object.freeze({
  [MIDIAS_DO_ANEXO.IMAGEM]: Object.freeze(['image/jpeg', 'image/png']),
  [MIDIAS_DO_ANEXO.AUDIO]: Object.freeze([
    'audio/aac',
    'audio/amr',
    'audio/mpeg',
    'audio/mp4',
    'audio/ogg',
  ]),
  [MIDIAS_DO_ANEXO.DOCUMENTO]: Object.freeze(['application/pdf']),
});

/** `limites.midiaMaxBytes`: imagem 5 MB; áudio e documento 16 MB (teto do armazenamento). */
export const TAMANHO_MAXIMO_DO_ANEXO = Object.freeze({
  [MIDIAS_DO_ANEXO.IMAGEM]: 5 * MB,
  [MIDIAS_DO_ANEXO.AUDIO]: 16 * MB,
  [MIDIAS_DO_ANEXO.DOCUMENTO]: 16 * MB,
});

/** `limites.legendaMax`. Áudio não aceita legenda. */
export const LEGENDA_MAXIMA = 1024;

/** Campo do multipart do upload. */
export const CAMPO_DO_ARQUIVO = 'arquivo';

/** Valor do `accept` do seletor de arquivo. */
export const ACCEPT_DO_ANEXO = Object.values(MIMES_DO_ANEXO).flat().join(',');

/** Etapas do envio em dois passos (para o progresso). */
export const ETAPAS_DO_ENVIO = Object.freeze({
  ARQUIVO: 'arquivo',
  MENSAGEM: 'mensagem',
});

/** Renova a URL da mídia este tempo antes de `expiraEm`, e nunca em menos de 5 s. */
export const MARGEM_DA_URL_MS = 30_000;
export const ESPERA_MINIMA_DA_URL_MS = 5_000;

/** Status HTTP de "arquivo indisponível" na leitura da mídia. */
export const STATUS_MIDIA_INDISPONIVEL = Object.freeze([404, 410]);
