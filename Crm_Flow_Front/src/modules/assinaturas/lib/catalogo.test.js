import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  ADDONS,
  alternarModulo,
  criaVersao,
  descreverCondicoes,
  edicaoDoItem,
  lerItem,
  PLANOS,
  valoresDoItem,
} from './catalogo.js';

const opcoes = {
  limites: ['usuarios', 'canais', 'contatos'],
  formasPagamento: ['pix', 'boleto', 'cartao'],
};
const modulos = [
  { key: 'crm', name: 'CRM', requer: [] },
  { key: 'financeiro', name: 'Financeiro', requer: ['crm'] },
  { key: 'extra', name: 'Extra', requer: ['financeiro'] },
];
const plano = {
  nome: 'Profissional',
  descricao: null,
  versao: {
    mensalCentavos: 24900,
    anualCentavos: null,
    limites: { usuarios: 5, canais: 2, contatos: null },
    modulos: ['crm', 'financeiro'],
    trialDias: 14,
    diaVencimento: 10,
    formasPagamento: ['boleto', 'pix'],
  },
};

test('plano novo: campos no mesmo nível, com os padrões', () => {
  const valores = { ...valoresDoItem(PLANOS, null, opcoes), nome: 'Grátis', mensalCentavos: '0' };

  assert.deepEqual(lerItem(PLANOS, valores).corpo, {
    nome: 'Grátis',
    descricao: null,
    mensalCentavos: 0,
    anualCentavos: null,
    limites: { usuarios: null, canais: null, contatos: null },
    modulos: [],
    trialDias: 0,
    diaVencimento: null,
    formasPagamento: ['boleto', 'cartao', 'pix'],
  });
});

test('edição: só o que mudou, limites inteiros, e o que cria versão', () => {
  const iniciais = valoresDoItem(PLANOS, plano, opcoes);
  const editar = (mudancas) =>
    edicaoDoItem(PLANOS, iniciais, lerItem(PLANOS, { ...iniciais, ...mudancas }).corpo);

  assert.deepEqual(editar({}), {});
  assert.deepEqual(editar({ modulos: ['financeiro', 'crm'] }), {});
  assert.deepEqual(editar({ nome: 'Pro' }), { nome: 'Pro' });
  assert.deepEqual(editar({ mensalCentavos: '199,90' }), { mensalCentavos: 19990 });

  assert.deepEqual(editar({ limites: { ...iniciais.limites, canais: '' } }), {
    limites: { usuarios: 5, canais: null, contatos: null },
  });

  assert.equal(criaVersao({ nome: 'Pro', descricao: null, arquivado: true }), false);
  assert.equal(criaVersao({ nome: 'Pro', trialDias: 7 }), true);
});

test('erros: sem preço, add-on de graça, faixas e nenhuma forma de pagamento', () => {
  const novo = valoresDoItem(PLANOS, null, opcoes);

  assert.deepEqual(
    Object.keys(
      lerItem(PLANOS, {
        ...novo,
        limites: { ...novo.limites, usuarios: '0' },
        trialDias: '366',
        diaVencimento: '29',
        formasPagamento: [],
      }).erros,
    ).sort(),
    ['diaVencimento', 'formasPagamento', 'limites.usuarios', 'mensalCentavos', 'nome', 'trialDias'],
  );

  const addon = { ...valoresDoItem(ADDONS, null, opcoes), nome: 'Canal', mensalCentavos: '0' };

  assert.ok(lerItem(ADDONS, addon).erros.mensalCentavos);

  assert.deepEqual(lerItem(ADDONS, { ...addon, mensalCentavos: '', anualCentavos: '10' }).corpo, {
    nome: 'Canal',
    descricao: null,
    mensalCentavos: null,
    anualCentavos: 1000,
    quantidadeMaxima: null,
  });
});

test('módulos: marcar traz os exigidos; desmarcar leva os dependentes', () => {
  assert.deepEqual(alternarModulo(modulos, [], 'extra', true), ['extra', 'financeiro', 'crm']);
  assert.deepEqual(alternarModulo(modulos, ['crm', 'financeiro', 'extra'], 'crm', false), []);
  assert.deepEqual(alternarModulo(modulos, ['crm', 'financeiro'], 'financeiro', false), ['crm']);
});

test('condições em português', () => {
  const textos = Object.fromEntries(
    descreverCondicoes(PLANOS, plano.versao, modulos).map(({ rotulo, texto }) => [rotulo, texto]),
  );

  assert.equal(textos.Contatos, 'Ilimitado');
  assert.equal(textos['Módulos'], 'CRM, Financeiro');
  assert.equal(textos['Teste grátis'], '14 dias');
  assert.equal(textos.Vencimento, 'Todo dia 10');
  assert.equal(textos['Preço anual'], '—');
});
