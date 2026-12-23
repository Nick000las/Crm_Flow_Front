import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  ajudaDoAddon,
  lerCancelamento,
  lerContratacao,
  lerPausa,
  lerTroca,
  linhasDeAddons,
  opcoesDeCancelamento,
  opcoesDePlano,
  valoresDaContratacao,
  valoresDaTroca,
} from './contratacao.js';

const PLANOS = [
  {
    id: 'p1',
    nome: 'Pro',
    versao: { id: 'v3', numero: 3, mensalCentavos: 100, anualCentavos: null },
  },
  {
    id: 'p2',
    nome: 'Max',
    versao: { id: 'v1', numero: 1, mensalCentavos: 200, anualCentavos: 900 },
  },
];
const ADDONS = [
  {
    id: 'a1',
    nome: 'Usuário',
    versao: { id: 'av2', numero: 2, mensalCentavos: 10, anualCentavos: null, quantidadeMaxima: 5 },
  },
];
const ASSINATURA = {
  ciclo: 'mensal',
  plano: { id: 'p1', versaoId: 'v2', numero: 2, nome: 'Pro' },
  addons: [
    { id: 'a1', versaoId: 'av2', numero: 2, nome: 'Usuário', quantidade: 3 },
    { id: 'a9', versaoId: 'av9', numero: 1, nome: 'Arquivado', quantidade: 1 },
  ],
};
const novas = { planos: PLANOS, linhas: linhasDeAddons(ADDONS) };
const daTroca = { planos: PLANOS, linhas: linhasDeAddons(ADDONS, ASSINATURA.addons) };
const trocar = (mudancas) =>
  lerTroca(ASSINATURA, { ...valoresDaTroca(ASSINATURA), ...mudancas }, daTroca);

test('contratar: corpo completo; add-on em branco ou zero fica de fora', () => {
  const valores = { ...valoresDaContratacao('c1'), planoId: 'p1', quantidades: { a1: '3' } };

  assert.deepEqual(lerContratacao(valores, novas).corpo, {
    clienteId: 'c1',
    planoId: 'p1',
    ciclo: 'mensal',
    addons: [{ addonId: 'a1', quantidade: 3 }],
    cupomId: null,
  });

  assert.deepEqual(
    lerContratacao({ ...valores, quantidades: { a1: '0' } }, novas).corpo.addons,
    [],
  );
});

test('contratar: falta de cliente e plano, ciclo sem preço e quantidade acima do máximo', () => {
  assert.deepEqual(Object.keys(lerContratacao(valoresDaContratacao(), novas).erros), [
    'clienteId',
    'planoId',
  ]);

  const anual = { ...valoresDaContratacao('c1'), planoId: 'p1', ciclo: 'anual' };

  assert.deepEqual(
    Object.keys(lerContratacao({ ...anual, quantidades: { a1: '1' } }, novas).erros),
    ['ciclo', 'addons.a1'],
  );

  assert.ok(
    lerContratacao({ ...anual, ciclo: 'mensal', quantidades: { a1: '6' } }, novas).erros[
      'addons.a1'
    ],
  );
});

test('troca: só o que mudou, e a lista de add-ons vai inteira', () => {
  assert.deepEqual(trocar({}).corpo, {});
  assert.deepEqual(trocar({ planoId: 'p1' }).corpo, { planoId: 'p1' });
  assert.deepEqual(trocar({ planoId: 'p2', ciclo: 'mensal' }).corpo, { planoId: 'p2' });

  assert.deepEqual(trocar({ quantidades: { a1: '4', a9: '1' } }).corpo, {
    addons: [
      { addonId: 'a1', quantidade: 4 },
      { addonId: 'a9', quantidade: 1 },
    ],
  });

  assert.deepEqual(trocar({ quantidades: {} }).corpo, { addons: [] });
});

test('troca: ciclo novo com add-on sem preço nele é erro; versão antiga fica com o back', () => {
  assert.deepEqual(Object.keys(trocar({ ciclo: 'anual' }).erros), ['addons.a1']);

  assert.deepEqual(trocar({ ciclo: 'anual', quantidades: { a9: '1' } }).corpo, {
    ciclo: 'anual',
    addons: [{ addonId: 'a9', quantidade: 1 }],
  });
});

test('opções de plano: o mesmo plano só aparece com versão mais nova', () => {
  const valores = (atual) => opcoesDePlano(PLANOS, 'mensal', atual).map(({ valor }) => valor);

  assert.deepEqual(valores(ASSINATURA.plano), ['p1', 'p2']);
  assert.deepEqual(valores({ id: 'p1', versaoId: 'v3' }), ['p2']);
  assert.match(opcoesDePlano(PLANOS, 'mensal', ASSINATURA.plano)[0].rotulo, /versão 3, a atual/);
  assert.match(opcoesDePlano(PLANOS, 'anual')[0].rotulo, /Sem preço no ciclo anual/);
});

test('add-on que está na assinatura em outra versão não mostra o preço de hoje', () => {
  const [linha] = linhasDeAddons(ADDONS, [{ ...ASSINATURA.addons[0], versaoId: 'av1', numero: 1 }]);

  assert.equal(ajudaDoAddon(linha, 'mensal'), 'Na versão 1, a que está na assinatura');
  assert.match(ajudaDoAddon(novas.linhas[0], 'mensal'), /por mês · até 5$/);
});

test('pausa: sem data, com data e volta antes da hora', () => {
  assert.deepEqual(lerPausa('', '2027-05-10'), { corpo: {} });
  assert.deepEqual(lerPausa('2027-05-11', '2027-05-10'), { corpo: { voltaEm: '2027-05-11' } });
  assert.ok(lerPausa('2027-05-10', '2027-05-10').erros.voltaEm);
  assert.ok(lerPausa('0027-05-10', '2027-05-10').erros.voltaEm);
});

test('cancelamento: motivo aparado; sem `quando`, vale a regra', () => {
  assert.deepEqual(lerCancelamento({ motivo: ' Fechou ', quando: '' }), {
    corpo: { motivo: 'Fechou' },
  });

  assert.equal(lerCancelamento({ motivo: 'Fechou', quando: 'imediato' }).corpo.quando, 'imediato');
  assert.ok(lerCancelamento({ motivo: ' a ', quando: '' }).erros.motivo);

  for (const assinatura of [
    { situacao: 'pausada', pausa: { em: null } },
    { situacao: 'inadimplente', pausa: { em: null } },
    { situacao: 'suspensa' },
    { situacao: 'inadimplente', cancelamento: { em: '2027-05-10' } },
  ]) {
    assert.deepEqual(opcoesDeCancelamento(assinatura), []);
  }

  assert.equal(opcoesDeCancelamento({ trialAte: '2027-04-20' })[0].rotulo, 'No fim do teste');
});
