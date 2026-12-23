/** @file Testa os grupos e o filtro das seções das Configurações do Atendimento. */
import assert from 'node:assert/strict';
import test from 'node:test';

import {
  gruposVisiveisDoAtendimento,
  SECOES_ANTIGAS,
  SECOES_CONFIGURACOES_ATENDIMENTO,
  secoesVisiveisDoAtendimento,
} from './secoes-configuracoes.js';

const dono = { role: 'DONO', modulosAtivos: ['atendimento'], featuresAtivas: [] };
const completo = {
  ...dono,
  featuresAtivas: ['atendimento.ia', 'atendimento.inbox', 'atendimento.canal_whatsapp'],
};
const chaves = (user) => secoesVisiveisDoAtendimento(user).map((secao) => secao.key);

test('sem flag só a limpeza de conversas; com todas, tudo; sem o módulo, nada', () => {
  assert.deepEqual(chaves(dono), ['privacidade']);
  assert.equal(chaves(completo).length, SECOES_CONFIGURACOES_ATENDIMENTO.length);
  assert.deepEqual(chaves({ ...completo, modulosAtivos: ['crm'] }), []);
});

test('o MASTER não vê o que é só do DONO: guiada e etiquetas', () => {
  const doMaster = chaves({ ...completo, role: 'MASTER' });

  assert.ok(!doMaster.includes('guiada'));
  assert.ok(!doMaster.includes('etiquetas'));
  assert.ok(doMaster.includes('canais'));
});

test('são 6 grupos; grupo sem seção visível some', () => {
  assert.equal(gruposVisiveisDoAtendimento(completo).length, 6);

  assert.deepEqual(
    gruposVisiveisDoAtendimento(dono).map((grupo) => grupo.key),
    ['whatsapp'],
  );
});

test('a chave é única e toda seção antiga leva a uma que existe', () => {
  const todas = SECOES_CONFIGURACOES_ATENDIMENTO.map((secao) => secao.key);

  assert.equal(new Set(todas).size, todas.length);

  for (const [antiga, atual] of Object.entries(SECOES_ANTIGAS)) {
    assert.ok(!todas.includes(antiga));
    assert.ok(todas.includes(atual));
  }
});
