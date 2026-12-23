import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ApiError } from '../../../services/api-error.js';
import { erroDaExclusao, MENSAGEM_ARQUIVOS_NAO_APAGADOS } from './tenant-exclusao.js';

test('503 de armazenamento: sempre a mensagem do contrato', () => {
  const error = new ApiError('Serviço indisponível', {
    status: 503,
    code: 'EXTERNAL_SERVICE_UNAVAILABLE',
    requestId: 'req-1',
  });
  const resultado = erroDaExclusao(error);

  assert.equal(resultado.message, MENSAGEM_ARQUIVOS_NAO_APAGADOS);
  assert.equal(resultado.status, 503);
  assert.equal(resultado.requestId, 'req-1');
});

test('outros erros saem como vieram', () => {
  const naoEncontrado = new ApiError('Tenant não encontrado', { status: 404, code: 'NOT_FOUND' });
  const outro503 = new ApiError('Fora do ar', { status: 503, code: 'SERVICE_UNAVAILABLE' });

  assert.equal(erroDaExclusao(naoEncontrado), naoEncontrado);
  assert.equal(erroDaExclusao(outro503), outro503);
});
