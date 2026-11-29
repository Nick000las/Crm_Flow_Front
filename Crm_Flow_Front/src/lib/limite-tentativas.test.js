import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ApiError, createApiErrorFromResponse, toApiError } from '../services/api-error.js';
import {
  ehLimiteDeTentativas,
  formatarContagem,
  LIMITE,
  partesDaEspera,
  prazoDoBloqueio,
  segundosDeEspera,
  segundosRestantes,
} from './limite-tentativas.js';

const AGORA = 1_700_000_000_000;

/** O erro como o `apiRequest` entrega: `createApiErrorFromResponse` + `retryAfter`. */
function erro429(retryAfter) {
  const erro = createApiErrorFromResponse(
    {
      statusCode: 429,
      data: null,
      error: {
        code: 'RATE_LIMITED',
        message: 'Muitas tentativas. Tente de novo em alguns minutos.',
      },
      requestId: 'req-1',
    },
    429,
  );

  if (retryAfter !== undefined) {
    erro.retryAfter = retryAfter;
  }

  return erro;
}

test('o 429 chega à tela com status, code, mensagem e retryAfter', () => {
  const erro = toApiError(erro429(300));

  assert.ok(erro instanceof ApiError);
  assert.equal(erro.status, 429);
  assert.equal(erro.code, 'RATE_LIMITED');
  assert.equal(erro.message, 'Muitas tentativas. Tente de novo em alguns minutos.');
  assert.equal(erro.retryAfter, 300);
});

test('ehLimiteDeTentativas: 429 ou RATE_LIMITED', () => {
  assert.equal(ehLimiteDeTentativas(erro429(300)), true);
  assert.equal(ehLimiteDeTentativas({ status: 429 }), true);
  assert.equal(ehLimiteDeTentativas({ status: null, code: 'RATE_LIMITED' }), true);
  assert.equal(ehLimiteDeTentativas({ status: 401, code: 'INVALID_CREDENTIALS' }), false);
  assert.equal(ehLimiteDeTentativas({ status: 400, code: 'VALIDATION_ERROR' }), false);
  assert.equal(ehLimiteDeTentativas(null), false);
  assert.equal(ehLimiteDeTentativas(undefined), false);
});

test('429 com Retry-After 300 → prazo em agora + 300 s', () => {
  assert.equal(segundosDeEspera(erro429(300)), 300);
  assert.equal(prazoDoBloqueio(erro429(300), AGORA), AGORA + 300_000);
});

test('arredonda para cima e respeita o teto de 900', () => {
  assert.equal(segundosDeEspera(erro429(899.2)), 900);
  assert.equal(segundosDeEspera(erro429(0.2)), 1);
  assert.equal(segundosDeEspera(erro429(900)), 900);
  assert.equal(segundosDeEspera(erro429(5000)), LIMITE.MAX_SEGUNDOS);
  assert.equal(prazoDoBloqueio(erro429(5000), AGORA), AGORA + 900_000);
});

test('sem Retry-After ou com valor inválido → 60 s (só defesa)', () => {
  assert.equal(segundosDeEspera(erro429()), LIMITE.SEGUNDOS_PADRAO);
  assert.equal(segundosDeEspera(erro429(null)), 60);
  assert.equal(segundosDeEspera(erro429(0)), 60);
  assert.equal(segundosDeEspera(erro429(-5)), 60);
  assert.equal(segundosDeEspera(erro429(Number.NaN)), 60);
  assert.equal(segundosDeEspera(erro429(Infinity)), 60);
  assert.equal(segundosDeEspera(erro429('abc')), 60);
  assert.equal(segundosDeEspera(erro429('')), 60);
  assert.equal(segundosDeEspera(erro429('120')), 120);
  assert.equal(prazoDoBloqueio(erro429(), AGORA), AGORA + 60_000);
});

test('401 e 400 não bloqueiam', () => {
  const erro401 = createApiErrorFromResponse(
    { statusCode: 401, error: { code: 'INVALID_CREDENTIALS', message: 'x' } },
    401,
  );
  const erro400 = createApiErrorFromResponse(
    { statusCode: 400, error: { code: 'VALIDATION_ERROR', message: 'x' } },
    400,
  );

  erro400.retryAfter = 30;

  assert.equal(segundosDeEspera(erro401), null);
  assert.equal(segundosDeEspera(erro400), null);
  assert.equal(prazoDoBloqueio(erro401, AGORA), null);
  assert.equal(prazoDoBloqueio(erro400, AGORA), null);
  assert.equal(prazoDoBloqueio(null, AGORA), null);
});

test('segundosRestantes: arredonda para cima e nunca fica negativo', () => {
  const prazo = AGORA + 300_000;

  assert.equal(segundosRestantes(prazo, AGORA), 300);
  assert.equal(segundosRestantes(prazo, AGORA + 1), 300);
  assert.equal(segundosRestantes(prazo, AGORA + 1_000), 299);
  assert.equal(segundosRestantes(prazo, prazo - 1), 1);
  assert.equal(segundosRestantes(prazo, prazo), 0);
  assert.equal(segundosRestantes(prazo, prazo + 60_000), 0);
  assert.equal(segundosRestantes(null, AGORA), 0);
  assert.equal(segundosRestantes(undefined, AGORA), 0);
  assert.equal(segundosRestantes(Number.NaN, AGORA), 0);
});

test('aba em segundo plano: o restante sai do relógio, não de ticks', () => {
  const prazo = prazoDoBloqueio(erro429(300), AGORA);

  // Dois minutos sem tick nenhum: o próximo cálculo já mostra o certo.
  assert.equal(segundosRestantes(prazo, AGORA + 120_000), 180);
});

test('partesDaEspera', () => {
  assert.deepEqual(partesDaEspera(299), { minutos: 4, segundos: 59 });
  assert.deepEqual(partesDaEspera(5), { minutos: 0, segundos: 5 });
  assert.deepEqual(partesDaEspera(900), { minutos: 15, segundos: 0 });
  assert.deepEqual(partesDaEspera(0), { minutos: 0, segundos: 0 });
  assert.deepEqual(partesDaEspera(-3), { minutos: 0, segundos: 0 });
  assert.deepEqual(partesDaEspera(59.1), { minutos: 1, segundos: 0 });
});

test('formatarContagem em m:ss', () => {
  assert.equal(formatarContagem(299), '4:59');
  assert.equal(formatarContagem(5), '0:05');
  assert.equal(formatarContagem(900), '15:00');
  assert.equal(formatarContagem(60), '1:00');
  assert.equal(formatarContagem(0), '0:00');
  assert.equal(formatarContagem(-10), '0:00');
  assert.equal(formatarContagem(Number.NaN), '0:00');
});
