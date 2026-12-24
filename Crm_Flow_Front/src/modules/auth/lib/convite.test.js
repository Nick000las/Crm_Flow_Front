import assert from 'node:assert/strict';
import { test } from 'node:test';

import { descreverLinkRuim, lerAceite } from './convite.js';

test('cada 410 tem a própria mensagem; os outros erros seguem o alerta', () => {
  const titulos = ['CONVITE_USADO', 'CONVITE_VENCIDO', 'CONVITE_INVALIDO'].map(
    (code) => descreverLinkRuim({ status: 410, code }).titulo,
  );

  assert.equal(new Set(titulos).size, 3);
  assert.equal(descreverLinkRuim({ status: 410, code: 'CONVITE_USADO' }).login, true);

  assert.equal(
    descreverLinkRuim({ status: 400, code: 'VALIDATION_ERROR', fields: { convite: ['x'] } }).titulo,
    titulos[2],
  );

  assert.equal(descreverLinkRuim({ status: 400, fields: { senha: ['x'] } }), null);
  assert.equal(descreverLinkRuim({ status: 403, code: 'TENANT_SUSPENSO' }), null);
  assert.equal(descreverLinkRuim(null), null);
});

test('aceite: o nome só vai se mudou', () => {
  const ler = (mudancas) =>
    lerAceite(
      { nome: 'Ana', senha: 'segredo-1', confirmacao: 'segredo-1', ...mudancas },
      {
        nome: 'Ana',
      },
    );

  assert.deepEqual(ler(), { corpo: { senha: 'segredo-1' } });
  assert.deepEqual(ler({ nome: ' Ana Souza ' }).corpo, { senha: 'segredo-1', nome: 'Ana Souza' });
  assert.ok(ler({ nome: '  ' }).erros.nome);
  assert.ok(ler({ senha: 'curta', confirmacao: 'curta' }).erros.senha);
  assert.ok(ler({ confirmacao: 'outra' }).erros.confirmacao);
});
