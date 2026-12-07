/**
 * @file Testa o rascunho da seção "Campos coletados".
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { aplicarAlteracoes, haAlteracoes, paraGravar } from './campos.js';

const SALVOS = [
  { chave: 'nome', coletar: false, obrigatorio: false },
  { chave: 'empresa', coletar: true, obrigatorio: true },
];

describe('rascunho dos campos do bot', () => {
  it('grava só os marcados', () => {
    assert.deepEqual(paraGravar(SALVOS), [{ chave: 'empresa', obrigatorio: true }]);
  });

  it('detecta mudança e ignora campo que deixou de vir', () => {
    const rascunho = aplicarAlteracoes(SALVOS, {
      nome: { coletar: true, obrigatorio: false },
      cpf: { coletar: true, obrigatorio: true },
    });

    assert.equal(haAlteracoes(SALVOS, rascunho), true);

    assert.deepEqual(
      paraGravar(rascunho).map((campo) => campo.chave),
      ['nome', 'empresa'],
    );
  });

  it('obrigatoriedade de campo desmarcado não conta como mudança', () => {
    const rascunho = aplicarAlteracoes(SALVOS, { nome: { coletar: false, obrigatorio: true } });

    assert.equal(haAlteracoes(SALVOS, rascunho), false);
  });
});
