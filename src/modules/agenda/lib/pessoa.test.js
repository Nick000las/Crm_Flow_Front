import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { payloadDaPessoa, proximoIndiceDaLista, rotuloDaPessoa, SEM_ATIVO } from './pessoa.js';

describe('pessoa no agendamento', () => {
  it('o nome cai para o telefone, o e-mail e um texto fixo', () => {
    assert.equal(rotuloDaPessoa({ nome: ' Ana ' }), 'Ana');
    assert.equal(rotuloDaPessoa({ nome: null, telefone: '11999' }), '11999');
    assert.equal(rotuloDaPessoa({ nome: '', email: 'a@b.c' }), 'a@b.c');
    assert.equal(rotuloDaPessoa({}), 'Cliente');
  });

  it('o cadastro rápido manda só o que foi preenchido', () => {
    assert.deepEqual(payloadDaPessoa({ nome: ' Ana ', telefone: ' ', email: '' }), { nome: 'Ana' });

    assert.deepEqual(payloadDaPessoa({ nome: 'Ana', telefone: '11999', email: 'a@b.c' }), {
      nome: 'Ana',
      telefone: '11999',
      email: 'a@b.c',
    });
  });

  it('as setas andam na lista e dão a volta', () => {
    assert.equal(proximoIndiceDaLista({ atual: SEM_ATIVO, total: 3, tecla: 'ArrowDown' }), 0);
    assert.equal(proximoIndiceDaLista({ atual: 2, total: 3, tecla: 'ArrowDown' }), 0);
    assert.equal(proximoIndiceDaLista({ atual: 0, total: 3, tecla: 'ArrowUp' }), 2);
    assert.equal(proximoIndiceDaLista({ atual: 0, total: 0, tecla: 'ArrowDown' }), SEM_ATIVO);
    assert.equal(proximoIndiceDaLista({ atual: 0, total: 3, tecla: 'a' }), null);
  });
});
