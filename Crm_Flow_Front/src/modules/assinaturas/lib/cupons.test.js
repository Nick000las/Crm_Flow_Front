import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  lerCupomNovo,
  lerEdicaoDoCupom,
  textoDaDuracao,
  textoDaValidade,
  textoDoDesconto,
  textoDosUsos,
  valoresDaValidade,
  valoresDoCupomNovo,
} from './cupons.js';

const novo = { ...valoresDoCupomNovo(), codigo: 'natal-15', percentual: '12,5' };

test('criar: só o campo do tipo e da duração escolhidos', () => {
  const comum = {
    codigo: 'NATAL-15',
    descricao: null,
    validoDe: null,
    validoAte: null,
    limiteUsos: null,
  };

  assert.deepEqual(lerCupomNovo({ ...novo, valorCentavos: '9', meses: '3' }).corpo, {
    ...comum,
    tipo: 'percentual',
    percentual: 12.5,
    duracao: 'uma_vez',
  });

  assert.deepEqual(
    lerCupomNovo({ ...novo, tipo: 'fixo', valorCentavos: '50', duracao: 'meses', meses: '3' })
      .corpo,
    { ...comum, tipo: 'fixo', valorCentavos: 5000, duracao: 'meses', meses: 3 },
  );
});

test('criar: recusa código, percentual, meses e validade errados', () => {
  assert.ok(lerCupomNovo({ ...novo, codigo: 'a b' }).erros.codigo);
  assert.ok(lerCupomNovo({ ...novo, duracao: 'meses' }).erros.meses);
  assert.ok(lerCupomNovo({ ...novo, tipo: 'fixo' }).erros.valorCentavos);

  assert.ok(
    lerCupomNovo({ ...novo, validoDe: '2027-02-01', validoAte: '2027-01-31' }).erros.validoAte,
  );

  for (const percentual of ['', '0', '100,01', '1,234', 'x']) {
    assert.ok(lerCupomNovo({ ...novo, percentual }).erros.percentual, percentual);
  }
});

test('editar: só validade, limite e descrição que mudaram', () => {
  const cupom = { descricao: null, validoDe: null, validoAte: '2027-01-31', limiteUsos: 50 };
  const valores = valoresDaValidade(cupom);

  assert.deepEqual(lerEdicaoDoCupom(cupom, valores).corpo, {});

  assert.deepEqual(lerEdicaoDoCupom(cupom, { ...valores, validoAte: '', limiteUsos: '60' }).corpo, {
    validoAte: null,
    limiteUsos: 60,
  });
});

test('textos do cupom', () => {
  assert.equal(textoDoDesconto({ tipo: 'percentual', percentual: 12.5 }), '12,5%');
  assert.equal(textoDaDuracao({ duracao: 'meses', meses: 1 }), 'Por 1 mês');
  assert.equal(textoDaValidade({ validoDe: null, validoAte: '2027-01-31' }), 'Até 31/01/2027');
  assert.equal(textoDaValidade({ validoDe: null, validoAte: null }), 'Sem prazo');
});

test('usos: com limite e sem limite', () => {
  assert.equal(textoDosUsos({ usos: 3, limiteUsos: 50 }), '3 de 50');
  assert.equal(textoDosUsos({ usos: 0, limiteUsos: null }), '0');
});
