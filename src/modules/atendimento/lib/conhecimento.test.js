import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ApiError } from '../../../services/api-error.js';
import {
  corpoDoItem,
  erroDaBase,
  quantidadeQueConta,
  tiposDaBase,
  validarItem,
  valoresDoItem,
} from './conhecimento.js';

const { faq, dadosFixos } = tiposDaBase();

test('os limites vêm do back quando chegam e têm padrão antes disso', () => {
  assert.equal(faq.limite2, 1500);
  assert.equal(tiposDaBase({ FAQ_RESPOSTA: 10 }).faq.limite2, 10);
  assert.equal(dadosFixos.maximoDeItens, 30);
});

test('validarItem exige os dois campos e respeita o limite', () => {
  assert.deepEqual(validarItem(faq, { campo1: '  ', campo2: 'x' }), {
    campo1: 'Informe pergunta.',
  });

  assert.match(
    validarItem(dadosFixos, { campo1: 'a'.repeat(61), campo2: 'x' }).campo1,
    /até 60 caracteres/,
  );

  assert.deepEqual(validarItem(faq, { campo1: 'P', campo2: 'R' }), {});
});

test('corpoDoItem apara o texto e só a FAQ leva `ativo`', () => {
  assert.deepEqual(corpoDoItem(faq, { campo1: ' P ', campo2: ' R ', ativo: false }), {
    pergunta: 'P',
    resposta: 'R',
    ativo: false,
  });

  assert.deepEqual(corpoDoItem(dadosFixos, { campo1: 'Endereço', campo2: 'Rua A', ativo: true }), {
    rotulo: 'Endereço',
    valor: 'Rua A',
  });
});

test('valoresDoItem abre o novo item ativo e vazio', () => {
  assert.deepEqual(valoresDoItem(faq, null), { campo1: '', campo2: '', ativo: true });

  assert.deepEqual(valoresDoItem(faq, { pergunta: 'P', resposta: 'R', ativo: false }), {
    campo1: 'P',
    campo2: 'R',
    ativo: false,
  });
});

test('FAQ inativa não conta para o limite de itens', () => {
  const itens = [{ ativo: true }, { ativo: false }];

  assert.equal(quantidadeQueConta(faq, itens), 1);
  assert.equal(quantidadeQueConta(dadosFixos, itens), 2);
});

test('erroDaBase leva o erro do campo ao campo e o resto ao alerta geral', () => {
  const doCampo = new ApiError('Inválido', { status: 400, fields: { resposta: ['Muito longa'] } });
  const geral = new ApiError('Limite', { status: 400, fields: { faq: ['Limite de 100'] } });

  assert.deepEqual(erroDaBase(faq, doCampo), { porCampo: { campo2: 'Muito longa' }, geral: null });
  assert.equal(erroDaBase(faq, geral).geral, geral);
  assert.deepEqual(erroDaBase(faq, null), { porCampo: {}, geral: null });
});
