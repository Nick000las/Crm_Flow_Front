/** @file Regras puras de tela do prazo de primeira resposta (S3-C04, S3-C05). */

export const LIMITES_DO_SLA = Object.freeze({
  PRAZO_MINIMO: 5,
  PRAZO_MAXIMO: 10_080,
  MAXIMO_MINIMO: 1,
  MAXIMO_MAXIMO: 5,
});

export const ESTADOS_DO_SLA = Object.freeze({ PERTO: 'perto', ESTOURADO: 'estourado' });

/**
 * O selo da conversa agora. Os instantes vêm do back (já contados só no horário de atendimento).
 *
 * @param {{ pertoEm: string | null, prazoEm: string } | null | undefined} sla
 * @param {number} agora  em milissegundos
 * @returns {'perto' | 'estourado' | null}
 */
export function estadoDoSla(sla, agora) {
  if (!sla) {
    return null;
  }

  if (agora >= Date.parse(sla.prazoEm)) {
    return ESTADOS_DO_SLA.ESTOURADO;
  }

  return sla.pertoEm && agora >= Date.parse(sla.pertoEm) ? ESTADOS_DO_SLA.PERTO : null;
}

/**
 * O formulário convertido no corpo do `PUT`; `null` se algum número é inválido. Prazo vazio
 * desliga o alerta (e o reencaminhamento).
 *
 * @param {{ prazo: string, reencaminhar: boolean, maximo: string }} formulario
 */
export function corpoDoSla({ prazo, reencaminhar, maximo }) {
  const inteiro = (texto, min, max) => {
    const valor = Number(texto.trim());

    return Number.isInteger(valor) && valor >= min && valor <= max ? valor : null;
  };
  const prazoMinutos = prazo.trim()
    ? inteiro(prazo, LIMITES_DO_SLA.PRAZO_MINIMO, LIMITES_DO_SLA.PRAZO_MAXIMO)
    : null;
  const maxReencaminhamentos = inteiro(
    maximo,
    LIMITES_DO_SLA.MAXIMO_MINIMO,
    LIMITES_DO_SLA.MAXIMO_MAXIMO,
  );

  if ((prazo.trim() && prazoMinutos === null) || maxReencaminhamentos === null) {
    return null;
  }

  return {
    prazoMinutos,
    reencaminhar: prazoMinutos !== null && reencaminhar,
    maxReencaminhamentos,
  };
}
