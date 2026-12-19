/**
 * @file Fim do trial do tenant (Negócio M6): o back guarda `trialAte` como o fim do dia no fuso do
 * tenant; aqui ele vira data legível e `AAAA-MM-DD` nesse fuso, e a situação (dias que faltam).
 * Puro.
 */

const FUSO_PADRAO = 'America/Sao_Paulo';
const DIA_ISO = /^\d{4}-\d{2}-\d{2}$/;
const MS_POR_DIA = 86_400_000;

function dataValida(iso) {
  const data = typeof iso === 'string' && iso ? new Date(iso) : null;

  return data && !Number.isNaN(data.getTime()) ? data : null;
}

function fusoValido(fuso) {
  if (typeof fuso !== 'string' || !fuso) {
    return FUSO_PADRAO;
  }

  try {
    new Intl.DateTimeFormat('pt-BR', { timeZone: fuso });

    return fuso;
  } catch {
    return FUSO_PADRAO;
  }
}

/**
 * ISO → `AAAA-MM-DD` do dia no fuso do tenant (valor do `<input type="date">`); inválido → `''`.
 *
 * @param {string | null | undefined} iso
 * @param {string | null | undefined} fuso IANA; sem fuso, São Paulo
 */
export function diaNoFuso(iso, fuso) {
  const data = dataValida(iso);

  if (!data) {
    return '';
  }

  // `en-CA` formata como AAAA-MM-DD.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: fusoValido(fuso),
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(data);
}

/**
 * ISO → "20/01/2030" no fuso do tenant; inválido → "—".
 *
 * @param {string | null | undefined} iso
 * @param {string | null | undefined} fuso
 */
export function formatarDiaNoFuso(iso, fuso) {
  const data = dataValida(iso);

  return data
    ? new Intl.DateTimeFormat('pt-BR', { timeZone: fusoValido(fuso), dateStyle: 'short' }).format(
        data,
      )
    : '—';
}

/**
 * Situação do trial no calendário do tenant: sem trial, em andamento (`dias` até o último dia;
 * 0 = termina hoje) ou encerrado. O fim do trial não muda o status sozinho: só manda o aviso.
 *
 * @param {string | null | undefined} trialAte
 * @param {string | null | undefined} fuso
 * @param {Date} [agora]
 * @returns {{ tipo: 'sem' } | { tipo: 'ativo', dias: number } | { tipo: 'encerrado' }}
 */
export function situacaoDoTrial(trialAte, fuso, agora = new Date()) {
  const fim = dataValida(trialAte);

  if (!fim) {
    return { tipo: 'sem' };
  }

  if (fim.getTime() < agora.getTime()) {
    return { tipo: 'encerrado' };
  }

  const ultimoDia = Date.parse(`${diaNoFuso(trialAte, fuso)}T00:00:00Z`);
  const hoje = Date.parse(`${diaNoFuso(agora.toISOString(), fuso)}T00:00:00Z`);

  return { tipo: 'ativo', dias: Math.max(0, Math.round((ultimoDia - hoje) / MS_POR_DIA)) };
}

/** Texto curto da situação. @param {ReturnType<typeof situacaoDoTrial>} situacao */
export function rotuloDaSituacaoDoTrial(situacao) {
  if (situacao.tipo === 'sem') {
    return 'Sem trial';
  }

  if (situacao.tipo === 'encerrado') {
    return 'Trial encerrado';
  }

  if (situacao.dias === 0) {
    return 'Termina hoje';
  }

  return situacao.dias === 1 ? 'Termina amanhã' : `Faltam ${situacao.dias} dias`;
}

/** `AAAA-MM-DD` aceito pelo `PUT /admin/tenants/:id/trial`. @param {string} dia */
export function diaDoTrialValido(dia) {
  return DIA_ISO.test(dia ?? '') && !Number.isNaN(new Date(`${dia}T12:00:00Z`).getTime());
}
