import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  linhasDasPendencias,
  mostraCartao,
  rotuloDoModulo,
  textoDoErro,
  textoDoInstante,
} from './pendencias-anonimizacao.js';
import { TEXTOS_PENDENCIAS_ANONIMIZACAO as T } from './pendencias-anonimizacao-textos.js';

const pendencia = (extra = {}) => ({
  id: 'p1',
  pessoaId: 'lead-1',
  modulo: 'atendimento',
  tentativas: 5,
  ultimoErro: 'P1001',
  proximaTentativaEm: '2026-11-30T18:00:00.000Z',
  criadaEm: '2026-11-30T12:00:00.000Z',
  ...extra,
});

test('mostraCartao: lista vazia é o normal, sem cartão', () => {
  assert.equal(mostraCartao([]), false);
  assert.equal(mostraCartao(null), false);
  assert.equal(mostraCartao(undefined), false);
  assert.equal(mostraCartao([pendencia()]), true);
});

test('textoDoErro: código técnico, sem traduzir', () => {
  assert.equal(textoDoErro('P1001'), 'Erro técnico (código P1001)');
  assert.equal(textoDoErro('  MODULO_SEM_GANCHO '), 'Erro técnico (código MODULO_SEM_GANCHO)');
  assert.equal(textoDoErro(null), null);
  assert.equal(textoDoErro(''), null);
});

test('rotuloDoModulo: desconhecido sai como veio', () => {
  assert.equal(rotuloDoModulo('atendimento'), T.moduloAtendimento);
  assert.equal(rotuloDoModulo('crm'), T.moduloCrm);
  assert.equal(rotuloDoModulo('agenda'), 'agenda');
});

test('textoDoInstante: inválido ou ausente vira traço', () => {
  assert.match(textoDoInstante('2026-11-30T12:00:00.000Z'), /\d{2}\/\d{2}\/\d{4}/);
  assert.equal(textoDoInstante(null), '—');
  assert.equal(textoDoInstante('lixo'), '—');
});

test('linhasDasPendencias: na ordem da resposta, já em texto', () => {
  const linhas = linhasDasPendencias([
    pendencia(),
    pendencia({ id: 'p2', modulo: 'crm', tentativas: 1, ultimoErro: null }),
  ]);

  assert.deepEqual(
    linhas.map(({ key, modulo, tentativas, erro }) => ({ key, modulo, tentativas, erro })),
    [
      { key: 'p1', modulo: 'Atendimento', tentativas: '5', erro: 'Erro técnico (código P1001)' },
      { key: 'p2', modulo: 'CRM', tentativas: '1', erro: T.semErro },
    ],
  );

  assert.equal(linhas[0].desde, textoDoInstante('2026-11-30T12:00:00.000Z'));
  assert.equal(linhas[0].proximaTentativa, textoDoInstante('2026-11-30T18:00:00.000Z'));
  assert.deepEqual(linhasDasPendencias(null), []);
});
