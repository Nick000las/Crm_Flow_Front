/**
 * @file Regras puras do bloco "Comportamento do bot" (S2-G09): limites (espelham o back), leitura
 * defensiva do valor, conferência antes de gravar e o corpo do PUT com a versão lida.
 */
import { TEXTOS_COMPORTAMENTO as T } from './comportamento-do-bot-textos.js';

/** Espelha `AINDA_ESTA_AI` do back (`bot/comportamento/constants.js`). */
export const LIMITES_DO_COMPORTAMENTO = Object.freeze({
  minutosMinimo: 10,
  minutosMaximo: 360,
  minutosPadrao: 30,
  textoMaximo: 300,
  textoPadrao: 'Oi! Ainda está por aí? Posso continuar de onde paramos.',
});

/**
 * @typedef {import('../api/comportamento-do-bot.api.js').ComportamentoDoBot} ComportamentoDoBot
 * @typedef {Omit<ComportamentoDoBot, 'aindaEstaAi'> & {
 *   aindaEstaAi: { ligado: boolean, minutos: string, texto: string },
 * }} RascunhoDoComportamento  os minutos como o campo os guarda (texto)
 */

/** Tudo desligado: o padrão seguro do back. */
export const COMPORTAMENTO_PADRAO = Object.freeze({
  irritacaoVaiParaHumano: false,
  responderCitando: false,
  dividirRespostaLonga: false,
  aindaEstaAi: Object.freeze({
    ligado: false,
    minutos: LIMITES_DO_COMPORTAMENTO.minutosPadrao,
    texto: '',
  }),
});

/**
 * O valor do back como o formulário usa; campo ausente ou fora do formato vale o padrão.
 *
 * @param {Partial<ComportamentoDoBot> | null | undefined} valor
 * @returns {RascunhoDoComportamento}
 */
export function rascunhoDoValor(valor) {
  const ainda = valor?.aindaEstaAi;
  const minutos = Number.isInteger(ainda?.minutos)
    ? ainda.minutos
    : LIMITES_DO_COMPORTAMENTO.minutosPadrao;

  return {
    irritacaoVaiParaHumano: valor?.irritacaoVaiParaHumano === true,
    responderCitando: valor?.responderCitando === true,
    dividirRespostaLonga: valor?.dividirRespostaLonga === true,
    aindaEstaAi: {
      ligado: ainda?.ligado === true,
      minutos: String(minutos),
      texto: typeof ainda?.texto === 'string' ? ainda.texto : '',
    },
  };
}

/**
 * O erro dos minutos, ou `null`.
 *
 * @param {string} minutos
 */
export function erroDosMinutos(minutos) {
  const { minutosMinimo: min, minutosMaximo: max } = LIMITES_DO_COMPORTAMENTO;
  const numero = Number(minutos);

  if (!/^\d+$/.test(minutos.trim()) || numero < min || numero > max) {
    return T.minutosForaDoLimite(min, max);
  }

  return null;
}

/**
 * O erro do texto, ou `null` (em branco vale o padrão).
 *
 * @param {string} texto
 */
export function erroDoTextoDoAviso(texto) {
  return texto.trim().length > LIMITES_DO_COMPORTAMENTO.textoMaximo
    ? T.textoLongo(LIMITES_DO_COMPORTAMENTO.textoMaximo)
    : null;
}

/**
 * Mudou algo em relação ao que está gravado?
 *
 * @param {RascunhoDoComportamento} a
 * @param {RascunhoDoComportamento} b
 */
export function mesmoComportamento(a, b) {
  return (
    a.irritacaoVaiParaHumano === b.irritacaoVaiParaHumano &&
    a.responderCitando === b.responderCitando &&
    a.dividirRespostaLonga === b.dividirRespostaLonga &&
    a.aindaEstaAi.ligado === b.aindaEstaAi.ligado &&
    a.aindaEstaAi.minutos.trim() === b.aindaEstaAi.minutos.trim() &&
    a.aindaEstaAi.texto.trim() === b.aindaEstaAi.texto.trim()
  );
}

/**
 * O corpo do PUT, com a versão lida (trava otimista).
 *
 * @param {RascunhoDoComportamento} rascunho
 * @param {number | undefined} versaoAtual
 * @returns {{ valor: ComportamentoDoBot, versaoAtual?: number }}
 */
export function corpoDoComportamento(rascunho, versaoAtual) {
  return {
    valor: {
      irritacaoVaiParaHumano: rascunho.irritacaoVaiParaHumano,
      responderCitando: rascunho.responderCitando,
      dividirRespostaLonga: rascunho.dividirRespostaLonga,
      aindaEstaAi: {
        ligado: rascunho.aindaEstaAi.ligado,
        minutos: Number(rascunho.aindaEstaAi.minutos.trim()),
        texto: rascunho.aindaEstaAi.texto.trim(),
      },
    },
    ...(Number.isInteger(versaoAtual) ? { versaoAtual } : {}),
  };
}
