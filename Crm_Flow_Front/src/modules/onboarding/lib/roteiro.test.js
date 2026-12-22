import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  passoAberto,
  proximoPendente,
  recebeProposta,
  resumoDosPassos,
  telaDoLink,
} from './roteiro.js';

const passos = [
  { alvo: 'a', estado: 'pendente' },
  { alvo: 'b', estado: 'feito' },
  { alvo: 'c', estado: 'pulado' },
  { alvo: 'd', estado: 'pendente' },
];

test('passo aberto: o escolhido, o próximo ou o primeiro', () => {
  assert.equal(passoAberto({ passos, proximo: 'd' }, 'b').alvo, 'b');
  assert.equal(passoAberto({ passos, proximo: 'd' }, null).alvo, 'd');
  assert.equal(passoAberto({ passos, proximo: 'd' }, 'sumiu').alvo, 'd');
  assert.equal(passoAberto({ passos, proximo: null }, null).alvo, 'a');
  assert.equal(passoAberto({ passos: [], proximo: null }, null), null);
});

test('próximo pendente: segue em frente, volta ao começo e nunca repete o atual', () => {
  assert.equal(proximoPendente(passos, 'a'), 'd');
  assert.equal(proximoPendente(passos, 'd'), 'a');
  assert.equal(proximoPendente([passos[0], passos[1]], 'a'), null);
});

test('resumo dos passos e alvos que aceitam Ajustar', () => {
  assert.equal(resumoDosPassos(passos), '1 de 4 passos prontos');
  assert.equal(recebeProposta('crm.lembretes'), true);
  assert.equal(recebeProposta('novo.alvo'), false);
});

test('tela do link: só a que existe e está liberada, sem sair do sistema', () => {
  const modulos = [
    { pages: [{ label: 'Alertas', path: '/alertas' }] },
    {
      pages: [
        { label: 'Leads', path: '/crm', ativoEm: ['/crm/leads'] },
        { label: 'Configurações', path: '/crm/configuracoes', ativoEm: ['/crm/configuracoes'] },
      ],
    },
  ];
  const secoes = [{ key: 'lembretes', label: 'Lembretes de tarefa' }];
  const tela = (link) => telaDoLink(link, modulos, secoes);

  assert.deepEqual(tela('/alertas'), { nome: 'Alertas', rota: '/alertas' });
  assert.equal(tela('/crm/leads/1?aba=x').nome, 'Leads');
  assert.equal(tela('/crm/configuracoes/lembretes').nome, 'Lembretes de tarefa');
  assert.equal(tela('/crm/configuracoes/campos'), null);
  assert.equal(telaDoLink('/crm/configuracoes/lembretes', modulos, []), null);
  assert.equal(tela('/financeiro/comissoes'), null);
  assert.equal(tela('/crm/leadsx'), null);
  assert.equal(tela('//alertas'), null);
  assert.equal(tela('https://site.test/alertas'), null);
  assert.equal(tela(undefined), null);
});
