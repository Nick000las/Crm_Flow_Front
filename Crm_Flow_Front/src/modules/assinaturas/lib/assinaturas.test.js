import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ApiError } from '../../../services/api-error.js';
import {
  erroPorCampo,
  errosSemCampo,
  lerInteiro,
  permissoesDe,
  soOQueMudou,
} from './assinaturas.js';

test('permissões vêm do back; suporte só lê, mesmo com o papel do DONO', () => {
  const tudo = { editarCliente: true, editarCatalogo: true, editarAssinatura: true };
  const nada = { editarCliente: false, editarCatalogo: false, editarAssinatura: false };
  const opcoes = { permissoes: tudo };

  assert.deepEqual(permissoesDe(opcoes, {}), tudo);

  assert.deepEqual(permissoesDe(opcoes, { impersonacao: { id: 'i' } }), nada);
  assert.deepEqual(permissoesDe(undefined, {}), nada);
});

test('inteiro: vazio é null; fora da faixa ou com vírgula é erro', () => {
  assert.deepEqual(lerInteiro(' '), { valor: null });
  assert.deepEqual(lerInteiro('28', { max: 28 }), { valor: 28 });
  assert.deepEqual(lerInteiro('0', { min: 0 }), { valor: 0 });

  for (const texto of ['0', '1,5', '-1', 'abc', '1000001']) {
    assert.ok('erro' in lerInteiro(texto), texto);
  }
});

test('só o que mudou, comparando listas e objetos por inteiro', () => {
  assert.deepEqual(soOQueMudou({ a: 1, b: [1], c: null }, { a: 1, b: [1, 2], c: null }), {
    b: [1, 2],
  });
});

test('erro por campo: tela, caminho com ponto, item de lista e nome repetido', () => {
  const invalido = new ApiError('Dados inválidos', {
    status: 400,
    code: 'VALIDATION_ERROR',
    fields: {
      'endereco.cep': ['CEP inválido'],
      'formasPagamento.0': ['Forma inválida'],
      _form: ['X'],
    },
  });
  const erro = erroPorCampo({ nome: 'Local' }, invalido);

  assert.equal(erro('nome'), 'Local');
  assert.equal(erro('endereco.cep'), 'CEP inválido');
  assert.equal(erro('formasPagamento'), 'Forma inválida');
  assert.equal(erro('telefone'), null);
  assert.deepEqual(errosSemCampo(invalido, ['endereco.cep', 'formasPagamento']), ['X']);

  const repetido = new ApiError('Já existe', { status: 409, code: 'RESOURCE_CONFLICT' });

  assert.equal(erroPorCampo({}, repetido, 'nome')('nome'), 'Já existe');
  assert.equal(erroPorCampo({}, repetido, 'nome')('descricao'), null);
});

test('409: a mensagem do campo que repete a do erro não aparece duas vezes', () => {
  const erro = new ApiError('Já foi cancelada', {
    status: 409,
    code: 'RESOURCE_CONFLICT',
    fields: { situacao: ['Já foi cancelada'] },
  });

  assert.deepEqual(errosSemCampo(erro, ['motivo']), []);
});
