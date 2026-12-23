import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';

import { segundosDeEspera } from '../lib/limite-tentativas.js';
import api from './api.js';

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

/** O 429 do contrato B0: mesmo corpo para e-mail existente ou não. */
function limite(headers = {}) {
  return Response.json(
    {
      statusCode: 429,
      data: null,
      error: {
        code: 'RATE_LIMITED',
        message: 'Muitas tentativas. Tente de novo em alguns minutos.',
      },
      requestId: 'req-1',
    },
    { status: 429, headers },
  );
}

test('429 do login: mensagem do back e Retry-After lido do cabeçalho', async () => {
  globalThis.fetch = async () => limite({ 'Retry-After': '873' });

  const erro = await api.post('/auth/login/password', { email: 'a@b.c', senha: 'x' }).then(
    () => assert.fail('deveria falhar'),
    (error) => error,
  );

  assert.equal(erro.status, 429);
  assert.equal(erro.code, 'RATE_LIMITED');
  assert.equal(erro.message, 'Muitas tentativas. Tente de novo em alguns minutos.');
  assert.equal(erro.retryAfter, 873);
  assert.equal(segundosDeEspera(erro), 873);
});

test('429 sem Retry-After legível: espera de segurança de 60 s', async () => {
  for (const headers of [{}, { 'Retry-After': 'Wed, 21 Oct 2026 07:28:00 GMT' }]) {
    globalThis.fetch = async () => limite(headers);

    const erro = await api.post('/auth/login', { email: 'a@b.c' }).catch((error) => error);

    assert.equal(erro.retryAfter, undefined);
    assert.equal(segundosDeEspera(erro), 60);
  }
});

test('Retry-After fora de um 429 é ignorado', async () => {
  globalThis.fetch = async () =>
    Response.json(
      { statusCode: 503, data: null, error: { code: 'X', message: 'Fora' } },
      { status: 503, headers: { 'Retry-After': '30' } },
    );

  const erro = await api.get('/qualquer').catch((error) => error);

  assert.equal(erro.status, 503);
  assert.equal(erro.retryAfter, undefined);
});
