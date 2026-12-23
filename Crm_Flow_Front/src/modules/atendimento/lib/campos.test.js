/**
 * @file Testa o rascunho da seção "Campos coletados".
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  aplicarAlteracoes,
  camposParaLiberar,
  haAlteracoes,
  liberacaoDoCampo,
  paraGravar,
} from './campos.js';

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

describe('liberar campo para o bot', () => {
  const PERMISSOES = {
    papeis: ['BOT'],
    campos: [
      { id: '1', chave: 'nome', acessos: { BOT: 'edit' } },
      { id: '2', chave: 'cpf', acessos: { BOT: 'hidden' } },
      { id: '3', chave: 'leadScore', acessos: { BOT: 'hidden' } },
    ],
  };

  it('lista só o que dá para liberar', () => {
    assert.deepEqual(
      camposParaLiberar(PERMISSOES, [{ chave: 'nome' }]).map((campo) => campo.chave),
      ['cpf'],
    );

    assert.deepEqual(camposParaLiberar({ papeis: ['OPERADOR'], campos: [] }, []), []);
    assert.deepEqual(camposParaLiberar(undefined, []), []);
  });

  it('manda o mapa inteiro do bot com o campo liberado', () => {
    assert.deepEqual(liberacaoDoCampo(PERMISSOES, '2'), { 1: 'edit', 2: 'edit', 3: 'hidden' });
  });
});
