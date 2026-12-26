import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ApiError } from '../../../services/api-error.js';
import {
  erroDaExclusao,
  MENSAGEM_ARQUIVOS_NAO_APAGADOS,
  podeExcluirTenant,
  validarExclusao,
} from './tenant-exclusao.js';

test('só empresa cancelada pode ser excluída', () => {
  assert.equal(podeExcluirTenant({ status: 'cancelado' }), true);

  for (const status of ['trial', 'active', 'past_due', 'suspenso', undefined]) {
    assert.equal(podeExcluirTenant({ status }), false);
  }
});

test('o nome confere com maiúsculas e acentos; o motivo tem de 10 a 500 caracteres', () => {
  const motivo = 'Pedido do cliente por e-mail';

  assert.deepEqual(validarExclusao({ confirmacaoNome: ' Clínica Ágil ', motivo }, 'Clínica Ágil'), {
    corpo: { confirmacaoNome: 'Clínica Ágil', motivo },
  });

  for (const confirmacaoNome of ['', 'clínica ágil', 'Clinica Agil']) {
    assert.deepEqual(
      Object.keys(validarExclusao({ confirmacaoNome, motivo }, 'Clínica Ágil').erros),
      ['confirmacaoNome'],
    );
  }

  assert.deepEqual(
    Object.keys(
      validarExclusao({ confirmacaoNome: 'Clínica Ágil', motivo: 'curto' }, 'Clínica Ágil').erros,
    ),
    ['motivo'],
  );
});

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
