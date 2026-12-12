import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  corpoDaAprovacao,
  descreverRotaDaAcao,
  duracoesPermitidas,
  ehSessaoEncerrada,
  mensagemDeBloqueio,
  modosPermitidos,
  rotuloDuracao,
  validarPedido,
} from './impersonacao.js';

test('o DONO só reduz: modos e durações permitidos', () => {
  assert.deepEqual(modosPermitidos('acao'), ['acao', 'leitura']);
  assert.deepEqual(modosPermitidos('leitura'), ['leitura']);
  assert.deepEqual(duracoesPermitidas(120), [15, 30, 60, 120]);
  assert.deepEqual(duracoesPermitidas(90), [15, 30, 60, 90]);
});

test('corpoDaAprovacao manda só o que foi reduzido', () => {
  const pedido = { modoPedido: 'acao', duracaoPedidaMinutos: 120 };

  assert.deepEqual(corpoDaAprovacao(pedido, { modo: 'acao', duracaoMinutos: 120 }), {});

  assert.deepEqual(corpoDaAprovacao(pedido, { modo: 'leitura', duracaoMinutos: 30 }), {
    modo: 'leitura',
    duracaoMinutos: 30,
  });

  // Nunca aumenta: leitura pedida não vira ação; duração maior é ignorada.
  assert.deepEqual(
    corpoDaAprovacao(
      { modoPedido: 'leitura', duracaoPedidaMinutos: 30 },
      { modo: 'acao', duracaoMinutos: 60 },
    ),
    {},
  );
});

test('validarPedido: motivo 10–500 e duração 15–1440', () => {
  assert.ok('erros' in validarPedido({ motivo: 'curto', modo: 'acao', duracaoMinutos: 60 }));

  assert.ok(
    'erros' in validarPedido({ motivo: 'Motivo suficiente', modo: 'x', duracaoMinutos: 60 }),
  );

  assert.ok(
    'erros' in validarPedido({ motivo: 'Motivo suficiente', modo: 'acao', duracaoMinutos: 10 }),
  );

  assert.deepEqual(
    validarPedido({ motivo: '  Erro ao importar  ', modo: 'leitura', duracaoMinutos: '30' }),
    {
      corpo: { motivo: 'Erro ao importar', modo: 'leitura', duracaoMinutos: 30 },
    },
  );
});

test('códigos da sessão de suporte', () => {
  assert.equal(ehSessaoEncerrada({ code: 'IMPERSONACAO_ENCERRADA' }), true);
  assert.match(mensagemDeBloqueio({ code: 'IMPERSONACAO_SOMENTE_LEITURA' }), /somente leitura/);

  assert.equal(
    mensagemDeBloqueio({ code: 'IMPERSONACAO_ACAO_BLOQUEADA' }),
    'O suporte não pode fazer esta ação.',
  );

  assert.equal(mensagemDeBloqueio({ code: 'FORBIDDEN' }), null);
});

test('rótulos e rota da trilha', () => {
  assert.equal(rotuloDuracao(30), '30 min');
  assert.equal(rotuloDuracao(120), '2 h');
  assert.equal(rotuloDuracao(90), '1 h 30 min');

  assert.equal(
    descreverRotaDaAcao({ rota: '/crm/leads/:id/notas/:notaId', parametros: { id: 'a1' } }),
    '/crm/leads/a1/notas/:notaId',
  );
});
