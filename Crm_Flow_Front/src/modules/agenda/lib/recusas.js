/**
 * @file As recusas do C14 em português, com a saída para a pessoa (S2-B03). O back responde 409
 * com `error.details.motivo` (lista fechada) quando o horário não vale mais; a tela troca o
 * motivo por uma frase que diz o que fazer, sem expor o código.
 */

const SAIDAS = Object.freeze({
  passado: 'Esse horário já passou. Escolha um horário a partir de agora.',
  antecedencia_minima:
    'Esse horário está mais perto do que a antecedência mínima da agenda permite. Escolha um mais adiante.',
  antecedencia_maxima:
    'Esse horário está mais longe do que a agenda aceita marcar. Escolha uma data mais próxima.',
  fora_do_expediente:
    'Esse horário está fora do expediente de quem atende. Escolha um dos horários livres.',
  bloqueado:
    'Esse horário está bloqueado (férias, feriado ou outro bloqueio). Escolha um dos horários livres.',
  ocupado:
    'Esse horário acabou de ser ocupado por outro agendamento. Atualizamos a agenda: escolha outro horário livre.',
  limite_do_dia: 'Quem atende já chegou ao limite de agendamentos desse dia. Escolha outro dia.',
  cancelada: 'Esse agendamento já foi cancelado. Atualizamos a agenda.',
  expirada: 'Esse agendamento expirou sem confirmação. Atualizamos a agenda.',
  chave_reutilizada: 'Esse pedido já foi enviado com outros dados. Tente de novo.',
});

const SAIDA_GENERICA =
  'A agenda mudou enquanto você mexia nela. Atualizamos a tela: confira e tente de novo.';

/**
 * A frase da recusa de horário (409). `null` quando o erro não é um conflito: quem chama mostra a
 * mensagem do back (400 de validação, 403, rede).
 *
 * @param {{ status?: number | null, details?: unknown } | null | undefined} erro
 * @returns {string | null}
 */
export function textoDaRecusa(erro) {
  if (erro?.status !== 409) {
    return null;
  }

  const motivo = /** @type {{ motivo?: string } | null | undefined} */ (erro.details)?.motivo;

  return SAIDAS[motivo] ?? SAIDA_GENERICA;
}

/**
 * A recusa pede um horário novo? (Todas pedem, menos agendamento já cancelado ou expirado.)
 *
 * @param {{ status?: number | null, details?: unknown } | null | undefined} erro
 */
export function recusaPedeOutroHorario(erro) {
  const motivo = /** @type {{ motivo?: string } | null | undefined} */ (erro?.details)?.motivo;

  return erro?.status === 409 && !['cancelada', 'expirada'].includes(motivo ?? '');
}
