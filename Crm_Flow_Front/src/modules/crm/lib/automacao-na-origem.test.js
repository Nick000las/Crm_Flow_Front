import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  avisosDaOrigem,
  candidatosDeDestino,
  destinoInicial,
  destinosLigadosDaOrigem,
  valoresNaOrigem,
} from './automacao-na-origem.js';

const automacao = (extra = {}) => ({
  ativa: false,
  origemId: null,
  statusInicial: null,
  regraDoDono: 'person_owner',
  donoId: null,
  ...extra,
});
const funil = (id, nome, tipo, extra = {}, auto = {}) => ({
  id,
  nome,
  tipo,
  ativo: true,
  status: [],
  automacao: automacao(auto),
  ...extra,
});

const vendas = funil('v1', 'Vendas', 'sales');
const outraVenda = funil('v2', 'Renovação', 'sales');
const posA = funil(
  's1',
  'Pós-venda',
  'service',
  {},
  { ativa: true, origemId: 'v1', statusInicial: 'novo' },
);
const posB = funil('s2', 'Suporte', 'service');
const posC = funil('s3', 'Onboarding', 'service', {}, { ativa: true, origemId: 'v2' });
const todos = [vendas, outraVenda, posA, posB, posC];

test('só Pós-venda ativos são candidatos a receber o card', () => {
  assert.deepEqual(
    candidatosDeDestino([...todos, funil('s9', 'Velho', 'service', { ativo: false })]).map(
      (f) => f.id,
    ),
    ['s1', 's2', 's3'],
  );
});

test('destinos ligados da origem e o inicial do seletor', () => {
  assert.deepEqual(
    destinosLigadosDaOrigem(todos, 'v1').map((f) => f.id),
    ['s1'],
  );

  assert.equal(destinoInicial(todos, 'v1'), 's1');
  assert.equal(destinoInicial([vendas, posB], 'v1'), '');
});

test('destino que já recebe desta origem mantém os valores; outro começa ligado nela', () => {
  assert.deepEqual(valoresNaOrigem(posA, 'v1'), {
    ativa: true,
    origemId: 'v1',
    statusInicial: 'novo',
    regraDoDono: 'person_owner',
    donoId: '',
  });

  assert.deepEqual(valoresNaOrigem(posB, 'v1'), {
    ativa: true,
    origemId: 'v1',
    statusInicial: '',
    regraDoDono: 'person_owner',
    donoId: '',
  });
});

test('destino que recebe de outra origem avisa que passa a receber só desta', () => {
  const { substitui, bloqueio } = avisosDaOrigem(todos, vendas, posC);

  assert.match(substitui, /"Onboarding" hoje recebe as vendas ganhas de "Renovação"/);
  assert.match(substitui, /passa a receber só de "Vendas"/);

  assert.equal(
    bloqueio,
    '"Pós-venda" já cria um negócio quando "Vendas" ganha. Com os dois ligados, cada venda ganha criaria dois negócios. Desligue a automação de "Pós-venda" ou escolha outro funil.',
  );
});

test('dois destinos para a mesma origem: o segundo é bloqueado e o primeiro não', () => {
  assert.match(avisosDaOrigem(todos, vendas, posB).bloqueio, /dois negócios/);
  assert.equal(avisosDaOrigem(todos, vendas, posA).bloqueio, null);
  assert.equal(avisosDaOrigem(todos, vendas, posA).substitui, null);
});

test('destino desligado ou de outra origem não bloqueia', () => {
  assert.equal(avisosDaOrigem([vendas, posB], vendas, posB).bloqueio, null);
  assert.equal(avisosDaOrigem([vendas, outraVenda, posC, posB], vendas, posB).bloqueio, null);
});
