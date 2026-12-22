import assert from 'node:assert/strict';
import { test } from 'node:test';

import { avisoDaRestauracao, estadoDaRegra, nomeDuplicado, previaDesatualizada } from './regras.js';

test('estado da regra: ativa, com alteração pendente ou sem ativação', () => {
  assert.equal(estadoDaRegra({ versaoAtiva: 2, rascunho: null }).chave, 'ativa');

  assert.equal(
    estadoDaRegra({ versaoAtiva: 2, rascunho: { a: 1 } }).rotulo,
    'Alteração pendente · versão 2',
  );

  assert.equal(estadoDaRegra({ versaoAtiva: null, rascunho: { a: 1 } }).chave, 'rascunho');
  assert.equal(estadoDaRegra({ versaoAtiva: null, rascunho: null }).rotulo, 'Sem ativação');
});

test('códigos de erro e aviso de restauração', () => {
  assert.equal(previaDesatualizada({ code: 'REGRA_PREVIA_DESATUALIZADA' }), true);
  assert.equal(nomeDuplicado({ code: 'OUTRO' }), false);
  assert.match(avisoDaRestauracao({ sensivel: true }), /só prepara o rascunho/);
  assert.match(avisoDaRestauracao({ sensivel: false }), /versão nova/);
});
