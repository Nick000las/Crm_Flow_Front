import assert from 'node:assert/strict';
import { test } from 'node:test';

import { acoesQueMudaram, errosDasAcoes, valoresDasAcoes } from './assistente.js';

const CONFIG = {
  liberaveis: [
    { acao: 'pessoa.ler', label: 'Ler pessoas', permitido: false },
    { acao: 'pessoa.criar', label: 'Criar pessoas', permitido: true },
    { acao: 'tag.alterar', label: 'Alterar tags', permitido: false },
  ],
  proibidas: [{ acao: 'pessoa.arquivar', label: 'Arquivar pessoas' }],
};

test('valores: um liga/desliga por liberável, como veio', () => {
  assert.deepEqual(valoresDasAcoes(CONFIG), {
    'pessoa.ler': false,
    'pessoa.criar': true,
    'tag.alterar': false,
  });
});

test('valores: permitido ausente conta como desligado', () => {
  const config = { liberaveis: [{ acao: 'pessoa.ler', label: 'Ler' }], proibidas: [] };

  assert.deepEqual(valoresDasAcoes(config), { 'pessoa.ler': false });
});

test('envio: só as ações que mudaram, nunca as proibidas', () => {
  const valores = { ...valoresDasAcoes(CONFIG), 'pessoa.ler': true, 'pessoa.criar': false };

  assert.deepEqual(acoesQueMudaram(valores, CONFIG), {
    'pessoa.ler': true,
    'pessoa.criar': false,
  });

  assert.deepEqual(acoesQueMudaram(valoresDasAcoes(CONFIG), CONFIG), {});
  assert.deepEqual(acoesQueMudaram({ 'pessoa.arquivar': true }, CONFIG), {});
});

test('erros: acoes.<acao> com pontos vai para a linha da liberável', () => {
  const erros = errosDasAcoes({ 'acoes.tag.alterar': ['Informe verdadeiro ou falso'] }, CONFIG);

  assert.deepEqual(erros, {
    porAcao: { 'tag.alterar': 'Informe verdadeiro ou falso' },
    geral: [],
  });
});

test('erros: proibida, desconhecida e acoes vazio vão para o alerta', () => {
  const erros = errosDasAcoes(
    {
      'acoes.pessoa.arquivar': ['Esta ação nunca é liberada para o Assistente'],
      'acoes.x.y': ['Ação desconhecida'],
      acoes: ['Informe ao menos uma ação'],
    },
    CONFIG,
  );

  assert.deepEqual(erros.porAcao, {});

  assert.deepEqual(erros.geral, [
    'Arquivar pessoas: Esta ação nunca é liberada para o Assistente',
    'x.y: Ação desconhecida',
    'Informe ao menos uma ação',
  ]);
});

test('erros: sem fields, nada', () => {
  assert.deepEqual(errosDasAcoes(undefined, CONFIG), { porAcao: {}, geral: [] });
});
