/**
 * @file Regras puras do bot na conversa (S1-D07): quando a faixa do bot aparece, o texto do
 * estado, o rótulo de cada prazo da pausa e quando reler o estado depois que a pausa vence.
 */
import { FOLGA_DO_FIM_DA_PAUSA_MS, MOTIVOS_DO_BOT_CALADO } from '../bot-na-conversa-constants.js';
import { TEXTOS_BOT_NA_CONVERSA as T } from './bot-na-conversa-textos.js';

const LOCALE = 'pt-BR';
const MINUTOS_POR_HORA = 60;

const formatoHora = new Intl.DateTimeFormat(LOCALE, { hour: '2-digit', minute: '2-digit' });
const formatoDiaHora = new Intl.DateTimeFormat(LOCALE, {
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

/**
 * A faixa só aparece com o bot ligado (flag de IA e chave do canal) e a conversa não encerrada.
 *
 * @param {import('../api/bot-na-conversa.api').BotDaConversa | null | undefined} bot
 */
export function mostrarFaixaDoBot(bot) {
  return Boolean(bot?.ligado) && bot.motivo !== MOTIVOS_DO_BOT_CALADO.CONVERSA_RESOLVIDA;
}

/**
 * Hora do fim da pausa: só a hora se for hoje; senão, dia e hora.
 *
 * @param {string} iso
 * @param {Date} agora
 */
export function rotuloDoFimDaPausa(iso, agora) {
  const fim = new Date(iso);

  if (Number.isNaN(fim.getTime())) {
    return '';
  }

  return fim.toDateString() === agora.toDateString()
    ? formatoHora.format(fim)
    : formatoDiaHora.format(fim);
}

/**
 * O texto do estado do bot na faixa.
 *
 * @param {import('../api/bot-na-conversa.api').BotDaConversa} bot
 * @param {Date} [agora]
 */
export function textoDoBot(bot, agora = new Date()) {
  if (bot.motivo === MOTIVOS_DO_BOT_CALADO.PAUSADO && bot.pausa) {
    const nome = bot.pausa.por?.nome;
    const ate = rotuloDoFimDaPausa(bot.pausa.ate, agora);

    return `${T.pausadoAte} ${ate}${nome ? ` ${T.por} ${nome}` : ''}`;
  }

  if (bot.motivo) {
    return T.motivos[bot.motivo] ?? T.motivos.desativado;
  }

  return T.ativo[bot.modoIa] ?? T.ativo.shadow;
}

/**
 * "Quem responde: a equipe · o negócio entrou numa etapa do funil que para o bot" (S2-AJ04).
 * Regra que o front não conhece: o motivo que o back mandou. Back sem o campo: `null`.
 *
 * @param {import('../api/bot-na-conversa.api').BotDaConversa | null | undefined} bot
 */
export function textoDeQuemResponde(bot) {
  const quem = bot?.quemResponde;

  if (!quem?.responde) {
    return null;
  }

  const TQ = T.quemResponde;
  const motivo = TQ.motivos[quem.regraAplicada] ?? quem.motivo ?? '';
  const nome = TQ.quem[quem.responde] ?? quem.responde;

  return `${TQ.rotulo} ${nome}${motivo ? ` · ${motivo}` : ''}`;
}

/**
 * "30 minutos", "1 hora", "4 horas"...
 *
 * @param {number} minutos
 */
export function rotuloDoPrazo(minutos) {
  if (minutos < MINUTOS_POR_HORA) {
    return `${minutos} minutos`;
  }

  const horas = Math.round(minutos / MINUTOS_POR_HORA);

  return horas === 1 ? '1 hora' : `${horas} horas`;
}

/**
 * Daqui a quanto reler o estado para a faixa sair da pausa quando ela vence; `null` sem pausa.
 *
 * @param {import('../api/bot-na-conversa.api').BotDaConversa | null | undefined} bot
 * @param {Date} [agora]
 */
export function esperaAteFimDaPausa(bot, agora = new Date()) {
  const ate = bot?.pausa?.ate ? Date.parse(bot.pausa.ate) : Number.NaN;

  if (Number.isNaN(ate)) {
    return null;
  }

  return Math.max(0, ate - agora.getTime()) + FOLGA_DO_FIM_DA_PAUSA_MS;
}
