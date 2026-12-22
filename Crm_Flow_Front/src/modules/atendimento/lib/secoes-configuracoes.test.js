/** @file Testa o filtro das seções das Configurações do Atendimento. */
import assert from 'node:assert/strict';
import test from 'node:test';

import {
  SECOES_CONFIGURACOES_ATENDIMENTO,
  secoesVisiveisDoAtendimento,
} from './secoes-configuracoes.js';

const dono = { role: 'DONO', modulosAtivos: ['atendimento'], featuresAtivas: [] };
const chaves = (user) => secoesVisiveisDoAtendimento(user).map((secao) => secao.key);

test('sem a IA só Privacidade; com a IA, todas; sem o módulo, nenhuma', () => {
  assert.deepEqual(chaves(dono), ['privacidade']);

  assert.equal(
    chaves({ ...dono, featuresAtivas: ['atendimento.ia'] }).length,
    SECOES_CONFIGURACOES_ATENDIMENTO.length,
  );

  assert.deepEqual(chaves({ ...dono, modulosAtivos: ['crm'] }), []);
});
