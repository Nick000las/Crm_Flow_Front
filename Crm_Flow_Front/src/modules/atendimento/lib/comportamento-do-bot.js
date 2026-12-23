/**
 * @file Regras puras do bloco "Durante a conversa" (S2-G09): leitura defensiva do valor e o corpo do
 * PUT com a versão lida.
 */

/** @typedef {import('../api/comportamento-do-bot.api.js').ComportamentoDoBot} ComportamentoDoBot */

/** Espelha `AINDA_ESTA_AI.MINUTOS_PADRAO` do back (`bot/comportamento/constants.js`). */
const MINUTOS_PADRAO = 30;

/**
 * O valor do back; campo ausente ou fora do formato vale o padrão (desligado).
 *
 * @param {Partial<ComportamentoDoBot> | null | undefined} valor
 * @returns {ComportamentoDoBot}
 */
export function valorDoComportamento(valor) {
  const ainda = valor?.aindaEstaAi;

  return {
    irritacaoVaiParaHumano: valor?.irritacaoVaiParaHumano === true,
    responderCitando: valor?.responderCitando === true,
    dividirRespostaLonga: valor?.dividirRespostaLonga === true,
    aindaEstaAi: {
      ligado: ainda?.ligado === true,
      minutos: Number.isInteger(ainda?.minutos) ? ainda.minutos : MINUTOS_PADRAO,
      texto: typeof ainda?.texto === 'string' ? ainda.texto : '',
    },
  };
}

/**
 * O corpo do PUT, com a versão lida (trava otimista).
 *
 * @param {ComportamentoDoBot} valor
 * @param {number | undefined} versaoAtual
 * @returns {{ valor: ComportamentoDoBot, versaoAtual?: number }}
 */
export const corpoDoComportamento = (valor, versaoAtual) => ({
  valor,
  ...(Number.isInteger(versaoAtual) ? { versaoAtual } : {}),
});
