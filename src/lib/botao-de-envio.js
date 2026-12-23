/**
 * @file Regras puras do estado visual, anúncio acessível e mensagem padrão do botão de envio
 * sob bloqueio de limite de tentativas (HTTP 429).
 */
import { formatarContagem, partesDaEspera } from './limite-tentativas.js';
import { textoDaEspera, textoDoBotaoBloqueado, TEXTOS_LIMITE } from './limite-tentativas-textos.js';

/**
 * Estado do botão de enviar do login, com o bloqueio do 429 (B0).
 * Bloqueado vence "enviando": o rótulo mostra a espera e o botão não gira.
 *
 * @param {{
 *   enviando?: boolean,
 *   bloqueado?: boolean,
 *   restantes?: number,
 *   rotulo: string,
 *   rotuloEnviando: string,
 * }} params
 * @returns {{ disabled: boolean, loading: boolean, texto: string, tempo: string | null }}
 *   `tempo` ('m:ss') só vem bloqueado: a tela o renderiza com algarismos tabulares.
 */
export function estadoDoBotao({ enviando, bloqueado, restantes = 0, rotulo, rotuloEnviando }) {
  if (bloqueado && restantes > 0) {
    const tempo = formatarContagem(restantes);

    return { disabled: true, loading: false, texto: textoDoBotaoBloqueado(tempo), tempo };
  }

  if (enviando) {
    return { disabled: true, loading: true, texto: rotuloEnviando, tempo: null };
  }

  return { disabled: false, loading: false, texto: rotulo, tempo: null };
}

/**
 * Texto do anúncio ao leitor de tela, só nas transições do bloqueio (não a
 * cada segundo). `null` = nada a anunciar.
 *
 * @param {{ antes: boolean, agora: boolean, restantes: number }} params
 * @returns {string | null}
 */
export function anuncioDoBloqueio({ antes, agora, restantes }) {
  if (antes === agora) {
    return null;
  }

  if (agora) {
    const { minutos, segundos } = partesDaEspera(restantes);

    return textoDaEspera(minutos, segundos);
  }

  return TEXTOS_LIMITE.liberado;
}

/**
 * Garante a mensagem do alerta de um 429: a da API; se vier vazia, o padrão.
 *
 * @template {{ message?: string }} T
 * @param {T} apiError
 * @returns {T}
 */
export function comMensagemDoLimite(apiError) {
  if (apiError?.message?.trim()) {
    return apiError;
  }

  apiError.message = TEXTOS_LIMITE.mensagemPadrao;

  return apiError;
}
