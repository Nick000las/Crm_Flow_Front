/**
 * @file Regras puras da gravação de áudio (S2-G06): escolha do formato que o WhatsApp aceita
 * (ou que dá para converter), máquina de estados, tradução do erro do navegador, nome do arquivo e cronômetro.
 */
import {
  DURACAO_MAXIMA_S,
  DURACAO_MINIMA_S,
  ERROS_DA_GRAVACAO as ERROS,
  ESTADOS_DA_GRAVACAO as ESTADOS,
  EVENTOS_DA_GRAVACAO as EVENTOS,
  EXTENSAO_DA_GRAVACAO,
  MIME_A_CONVERTER,
  MIMES_DE_GRAVACAO,
} from '../gravacao-constants.js';
import { normalizarMime } from './anexo.js';
import { webmParaOgg } from './webm-para-ogg.js';

/**
 * O primeiro formato aproveitável pelo canal que o navegador sabe gravar; `null` se nenhum.
 *
 * @param {(mime: string) => boolean} [suporta]  `MediaRecorder.isTypeSupported`
 * @returns {string | null}
 */
export function escolherMimeDeGravacao(suporta) {
  if (typeof suporta !== 'function') {
    return null;
  }

  return MIMES_DE_GRAVACAO.find((mime) => suporta(mime)) ?? null;
}

/**
 * Se o ambiente consegue gravar com o formato do canal.
 *
 * @param {{ mediaDevices?: { getUserMedia?: unknown } } | undefined} navegador  `navigator`
 * @param {{ isTypeSupported?: (mime: string) => boolean } | undefined} gravador  `MediaRecorder`
 * @returns {{ ok: true, mime: string } | { ok: false, motivo: string }}
 */
export function suporteDeGravacao(navegador, gravador) {
  if (typeof navegador?.mediaDevices?.getUserMedia !== 'function' || !gravador) {
    return { ok: false, motivo: ERROS.SEM_SUPORTE };
  }

  const mime = escolherMimeDeGravacao(gravador.isTypeSupported?.bind(gravador));

  return mime ? { ok: true, mime } : { ok: false, motivo: ERROS.SEM_FORMATO };
}

/** Gravou em WebM: o WhatsApp só aceita depois de converter. */
export const precisaConverter = (mime) => normalizarMime(mime) === normalizarMime(MIME_A_CONVERTER);

/**
 * A gravação no formato do canal: WebM vira OGG; o resto passa direto. Rejeita se não converter.
 *
 * @param {Blob} blob
 * @returns {Promise<Blob>}
 */
export async function prepararGravacao(blob) {
  if (!precisaConverter(blob.type)) {
    return blob;
  }

  const paginas = webmParaOgg(new Uint8Array(await blob.arrayBuffer()));

  return new Blob(paginas, { type: 'audio/ogg' });
}

/** `NotAllowedError` etc. do `getUserMedia` viram o motivo da interface. */
export function motivoDoErroDoNavegador(erro) {
  switch (erro?.name) {
    case 'NotAllowedError':
    case 'SecurityError':
    case 'PermissionDeniedError':
      return ERROS.RECUSADO;
    case 'NotFoundError':
    case 'OverconstrainedError':
    case 'DevicesNotFoundError':
      return ERROS.SEM_MICROFONE;
    case 'NotReadableError':
    case 'AbortError':
    case 'TrackStartError':
      return ERROS.OCUPADO;
    default:
      return ERROS.FALHOU;
  }
}

export const ESTADO_INICIAL_DA_GRAVACAO = Object.freeze({
  estado: ESTADOS.OCIOSO,
  segundos: 0,
  motivo: null,
});

/**
 * Máquina de estados: ocioso → pedindo (permissão) → gravando → ocioso (arquivo entregue) ou erro.
 * Evento fora de hora é ignorado (devolve o mesmo estado).
 *
 * @param {typeof ESTADO_INICIAL_DA_GRAVACAO} atual
 * @param {{ tipo: string, segundos?: number, motivo?: string }} evento
 */
export function reduzirGravacao(atual, evento) {
  const { estado } = atual;

  switch (evento.tipo) {
    case EVENTOS.INICIAR:
      return estado === ESTADOS.OCIOSO || estado === ESTADOS.ERRO
        ? { estado: ESTADOS.PEDINDO, segundos: 0, motivo: null }
        : atual;
    case EVENTOS.PERMITIDO:
      return estado === ESTADOS.PEDINDO
        ? { estado: ESTADOS.GRAVANDO, segundos: 0, motivo: null }
        : atual;
    case EVENTOS.TEMPO:
      return estado === ESTADOS.GRAVANDO && evento.segundos !== atual.segundos
        ? { ...atual, segundos: Math.min(evento.segundos, DURACAO_MAXIMA_S) }
        : atual;
    case EVENTOS.FINALIZAR:
      return estado === ESTADOS.GRAVANDO ? ESTADO_INICIAL_DA_GRAVACAO : atual;
    case EVENTOS.CANCELAR:
      return estado === ESTADOS.OCIOSO ? atual : ESTADO_INICIAL_DA_GRAVACAO;
    case EVENTOS.FALHAR:
      return estado === ESTADOS.OCIOSO
        ? atual
        : { estado: ESTADOS.ERRO, segundos: 0, motivo: evento.motivo ?? ERROS.FALHOU };
    default:
      return atual;
  }
}

/** Gravando ou aguardando a permissão: o microfone está (ou vai ficar) ocupado. */
export const gravacaoEmAndamento = ({ estado }) =>
  estado === ESTADOS.PEDINDO || estado === ESTADOS.GRAVANDO;

/** Segundos inteiros decorridos, limitados ao máximo. */
export const segundosDecorridos = (inicio, agora) =>
  Math.min(Math.max(Math.floor((agora - inicio) / 1000), 0), DURACAO_MAXIMA_S);

export const atingiuOLimite = (segundos) => segundos >= DURACAO_MAXIMA_S;

/** A gravação só vira anexo se passou do mínimo (e tem bytes). */
export const duracaoValida = (segundos, bytes) => segundos >= DURACAO_MINIMA_S && bytes > 0;

/**
 * Nome do arquivo gravado: `audio-20260102-1530.ogg`; vazio se o MIME não é de gravação.
 *
 * @param {string} mime
 * @param {Date} [data]
 */
export function nomeDaGravacao(mime, data = new Date()) {
  const extensao = EXTENSAO_DA_GRAVACAO[normalizarMime(mime)];

  if (!extensao) {
    return '';
  }

  const p = (n) => String(n).padStart(2, '0');
  const dia = `${data.getFullYear()}${p(data.getMonth() + 1)}${p(data.getDate())}`;

  return `audio-${dia}-${p(data.getHours())}${p(data.getMinutes())}.${extensao}`;
}
