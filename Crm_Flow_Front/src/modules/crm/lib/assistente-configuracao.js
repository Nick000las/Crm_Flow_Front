/**
 * @file Regras puras do assistente de configuração (Negócio M8.2): quem o vê, a conversa guardada
 * na tela (o back não a guarda), o limite de mensagens e quando o campo some.
 */
import { ROLES } from '../../../lib/roles.js';

export const ALVO_LEMBRETES = 'crm.lembretes';
export const ALVO_COMISSAO = 'financeiro.comissao';
export const ALVO_ALERTAS = 'core.alertas';

export const LIMITES_ASSISTENTE = Object.freeze({ MENSAGENS: 20, TEXTO: 2000 });

export const SITUACAO_PROPOSTA = 'proposta';

/** @type {{ mensagens: Mensagem[], resposta: Resposta | null }} */
export const CONVERSA_VAZIA = Object.freeze({ mensagens: [], resposta: null });

const AVISO_DO_MOTIVO = Object.freeze({
  teto_mensal: 'O limite de IA deste mês acabou. Use o formulário.',
});
const AVISO_INDISPONIVEL = 'O assistente não está disponível agora. Use o formulário.';

/** Códigos que tiram o campo da tela (o formulário continua). */
const CODIGOS_QUE_ESCONDEM = new Set([
  'ASSISTENTE_INDISPONIVEL',
  'MODULE_NOT_ENABLED',
  'FORBIDDEN',
  'IMPERSONACAO_ACAO_BLOQUEADA',
]);

/**
 * @typedef {import('../api/assistente-configuracao.api.js').MensagemDaConversa} Mensagem
 * @typedef {import('../api/assistente-configuracao.api.js').RespostaDoAssistente} Resposta
 */

/** Só o DONO, e nunca numa sessão de suporte (gasta o teto de IA do cliente). */
export const podeUsarAssistente = (user) => user?.role === ROLES.DONO && !user?.impersonacao;

/**
 * @param {import('../api/assistente-configuracao.api.js').AlvosDoAssistente | undefined} resposta
 * @param {string} alvo
 */
export const alvoDisponivel = (resposta, alvo) =>
  resposta?.disponivel === true && (resposta.alvos ?? []).some((item) => item.alvo === alvo);

/** O que vai no próximo turno; só entra na conversa quando o back responder. */
export const comFalaDoCliente = (mensagens, texto) => [
  ...mensagens,
  { autor: 'cliente', texto: texto.trim() },
];

/**
 * A conversa depois da resposta. A proposta entra como o texto da prévia, para poder continuar.
 *
 * @param {Mensagem[]} enviadas
 * @param {Resposta} resposta
 */
export function conversaRespondida(enviadas, resposta) {
  const texto = resposta.situacao === SITUACAO_PROPOSTA ? resposta.previa.texto : resposta.texto;

  return {
    mensagens: [
      ...enviadas,
      { autor: 'assistente', texto: texto.slice(0, LIMITES_ASSISTENTE.TEXTO) },
    ],
    resposta,
  };
}

/** Não cabe mais uma mensagem (a 21ª dá 400). A última proposta ainda pode ser confirmada. */
export const conversaCheia = (mensagens) => mensagens.length >= LIMITES_ASSISTENTE.MENSAGENS;

/** @param {{ resposta: Resposta | null }} conversa */
export const propostaDaConversa = ({ resposta }) =>
  resposta?.situacao === SITUACAO_PROPOSTA ? resposta : null;

/**
 * O aviso a mostrar quando o erro tira o campo da tela; `null` = o campo fica e a conversa também.
 *
 * @param {{ code?: string, details?: any } | null | undefined} erro
 */
export function avisoQueEsconde(erro) {
  if (!CODIGOS_QUE_ESCONDEM.has(erro?.code)) {
    return null;
  }

  return AVISO_DO_MOTIVO[erro.details?.motivo] ?? AVISO_INDISPONIVEL;
}

/** Id do item que a proposta altera (só vem no caminho, às vezes antes de `/rascunho`); `null` ao criar. */
export function idDaProposta({ acao, salvar }) {
  return acao === 'alterar'
    ? decodeURIComponent(
        salvar.caminho
          .replace(/\/rascunho$/, '')
          .split('/')
          .at(-1),
      )
    : null;
}
