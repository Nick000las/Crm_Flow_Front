/**
 * @file Testes de quem troca o catálogo do CRM pelo atalho do atendimento.
 */
import assert from 'node:assert/strict';
import test from 'node:test';

import { podeAbrirCatalogoDoAtendimento } from './atalho-do-catalogo.js';

const DONO = {
  role: 'DONO',
  modulosAtivos: ['crm', 'atendimento'],
  featuresAtivas: ['atendimento.ia'],
};

test('só quem abre a seção no atendimento recebe o atalho', () => {
  assert.equal(podeAbrirCatalogoDoAtendimento(DONO), true);
  assert.equal(podeAbrirCatalogoDoAtendimento({ ...DONO, role: 'OPERADOR' }), false);
  assert.equal(podeAbrirCatalogoDoAtendimento({ ...DONO, modulosAtivos: ['crm'] }), false);
  assert.equal(podeAbrirCatalogoDoAtendimento({ ...DONO, featuresAtivas: [] }), false);
  assert.equal(podeAbrirCatalogoDoAtendimento(null), false);
});
