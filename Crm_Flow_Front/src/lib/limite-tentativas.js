/**
 * @file Limite de tentativas do login (B0): cálculo puro de prazo, segundos restantes e
 * formatação da contagem regressiva para HTTP 429 `RATE_LIMITED`.
 */

export const LIMITE = Object.freeze({
  STATUS: 429,
  CODIGO: 'RATE_LIMITED',
  /** Teto do contrato: o back nunca pede mais que 15 minutos. */
  MAX_SEGUNDOS: 900,
  /**
   * Só defesa: o contrato diz que o 429 sempre traz `Retry-After`. Se ele
   * faltar ou vier inválido (o `apiRequest` não grava valor ≤ 0 nem
   * não-numérico, como a forma HTTP-date), a tela ainda bloqueia por 1 minuto
   * em vez de liberar na hora e convidar a mais um 429.
   */
  SEGUNDOS_PADRAO: 60,
});

/**
 * @typedef {{ status?: number | null, code?: string | null, retryAfter?: unknown }} ErroComLimite
 */

/** @param {ErroComLimite | null | undefined} error */
export function ehLimiteDeTentativas(error) {
  if (!error || typeof error !== 'object') {
    return false;
  }

  return error.status === LIMITE.STATUS || error.code === LIMITE.CODIGO;
}

/**
 * Segundos de espera, inteiro de 1 a `LIMITE.MAX_SEGUNDOS`, arredondado para
 * cima (899.2 → 900). `null` quando o erro não é de limite de tentativas.
 *
 * @param {ErroComLimite | null | undefined} error
 * @returns {number | null}
 */
export function segundosDeEspera(error) {
  if (!ehLimiteDeTentativas(error)) {
    return null;
  }

  const bruto = error.retryAfter;
  const valor = typeof bruto === 'number' || typeof bruto === 'string' ? Number(bruto) : NaN;

  // `Number('')` é 0, então texto vazio também cai no padrão.
  if (!Number.isFinite(valor) || valor <= 0) {
    return LIMITE.SEGUNDOS_PADRAO;
  }

  return Math.min(LIMITE.MAX_SEGUNDOS, Math.max(1, Math.ceil(valor)));
}

/**
 * Instante (ms) em que o envio volta a valer, ou `null` se o erro não bloqueia.
 *
 * @param {ErroComLimite | null | undefined} error
 * @param {number} [agora] ms; padrão `Date.now()`
 * @returns {number | null}
 */
export function prazoDoBloqueio(error, agora = Date.now()) {
  const segundos = segundosDeEspera(error);

  return segundos === null ? null : agora + segundos * 1000;
}

/**
 * Segundos que faltam até o prazo, inteiro ≥ 0 arredondado para cima (assim
 * a contagem só mostra 0:00 quando o prazo passou de fato).
 *
 * @param {number | null | undefined} prazo ms
 * @param {number} [agora] ms; padrão `Date.now()`
 */
export function segundosRestantes(prazo, agora = Date.now()) {
  if (typeof prazo !== 'number' || !Number.isFinite(prazo)) {
    return 0;
  }

  return Math.max(0, Math.ceil((prazo - agora) / 1000));
}

/** @param {unknown} segundos */
function inteiroNaoNegativo(segundos) {
  const valor = Number(segundos);

  return Number.isFinite(valor) && valor > 0 ? Math.ceil(valor) : 0;
}

/**
 * @param {number} segundos
 * @returns {{ minutos: number, segundos: number }}
 */
export function partesDaEspera(segundos) {
  const total = inteiroNaoNegativo(segundos);

  return { minutos: Math.floor(total / 60), segundos: total % 60 };
}

/**
 * Contagem no formato `m:ss` ('4:59', '0:05', '15:00').
 *
 * @param {number} segundos
 */
export function formatarContagem(segundos) {
  const partes = partesDaEspera(segundos);

  return `${partes.minutos}:${String(partes.segundos).padStart(2, '0')}`;
}
