import assert from 'node:assert/strict';
import { test } from 'node:test';

import { MODULO_CORE, TEXTOS_NOTIFICACAO, TIPO_EVENTO_FALHO } from './notificacoes-textos.js';

test('constantes do aviso de evento falho batem com o contrato do back', () => {
  assert.equal(MODULO_CORE, 'core');
  assert.equal(TIPO_EVENTO_FALHO, 'evento_falho');
});

test('textos de leitor de tela são fixos e imutáveis', () => {
  assert.equal(TEXTOS_NOTIFICACAO.prefixoAviso, 'Aviso: ');
  assert.equal(Object.isFrozen(TEXTOS_NOTIFICACAO), true);
});
