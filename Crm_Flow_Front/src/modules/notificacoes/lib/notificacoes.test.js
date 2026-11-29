import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  aparenciaDaNotificacao,
  destinoDaNotificacao,
  rotuloDoSino,
  textoDoContador,
  totalDePaginasNotificacoes,
} from './notificacoes.js';

test('CRM: /crm/leads vira a lista com o filtro na URL', () => {
  const destino = destinoDaNotificacao({
    modulo: 'crm',
    dados: {
      rota: '/crm/leads',
      filtro: { esfriando: true, usuarioResponsavelId: 'u-1' },
      total: 3,
    },
  });
  const url = new URL(destino, 'http://x');

  assert.equal(url.pathname, '/crm');

  assert.deepEqual(JSON.parse(url.searchParams.get('f')), {
    filtros: [],
    usuarioResponsavelId: 'u-1',
    esfriando: true,
  });
});

test('CRM com leadId (crm.lead_atribuido) abre o lead', () => {
  assert.equal(
    destinoDaNotificacao({ modulo: 'crm', dados: { rota: '/crm/leads', leadId: 'l-1' } }),
    '/crm/leads/l-1',
  );
});

test('CRM: crm.leads_atribuidos abre a lista filtrada pelo responsável', () => {
  const destino = destinoDaNotificacao({
    modulo: 'crm',
    dados: {
      rota: '/crm/leads',
      filtro: { usuarioResponsavelId: 'u-1' },
      importJobId: 'j-1',
      total: 3,
    },
  });
  const url = new URL(destino, 'http://x');

  assert.equal(url.pathname, '/crm');

  assert.deepEqual(JSON.parse(url.searchParams.get('f')), {
    filtros: [],
    usuarioResponsavelId: 'u-1',
  });
});

test('CRM sem filtro vai para a lista limpa', () => {
  assert.equal(destinoDaNotificacao({ modulo: 'crm', dados: { rota: '/crm/leads' } }), '/crm');
});

test('módulo sem regra usa dados.rota interna; externa ou ausente não navega', () => {
  assert.equal(destinoDaNotificacao({ modulo: 'agenda', dados: { rota: '/agenda' } }), '/agenda');

  assert.equal(
    destinoDaNotificacao({ modulo: 'agenda', dados: { rota: 'https://mal.example' } }),
    null,
  );

  assert.equal(destinoDaNotificacao({ modulo: 'agenda', dados: { rota: '//mal.example' } }), null);
  assert.equal(destinoDaNotificacao({ modulo: 'agenda', dados: null }), null);
});

test('contador e rótulo do sino', () => {
  assert.equal(textoDoContador(0), '');
  assert.equal(textoDoContador(3), '3');
  assert.equal(textoDoContador(10), '9+');
  assert.equal(textoDoContador(undefined), '');
  assert.equal(rotuloDoSino(0), 'Notificações');
  assert.equal(rotuloDoSino(1), 'Notificações, 1 não lida');
  assert.equal(rotuloDoSino(4), 'Notificações, 4 não lidas');
});

test('total de páginas nunca é zero', () => {
  assert.equal(totalDePaginasNotificacoes(0), 1);
  assert.equal(totalDePaginasNotificacoes(21, 10), 3);
});

test('CRM sem responsável: o filtro vai inteiro para a URL', () => {
  const destino = destinoDaNotificacao({
    modulo: 'crm',
    dados: { rota: '/crm/leads', filtro: { esfriando: true, semResponsavel: true }, total: 2 },
  });

  assert.deepEqual(JSON.parse(new URL(destino, 'http://x').searchParams.get('f')), {
    filtros: [],
    esfriando: true,
    semResponsavel: true,
  });
});

test('aparência: só core/evento_falho é aviso', () => {
  assert.equal(aparenciaDaNotificacao({ modulo: 'core', tipo: 'evento_falho' }), 'aviso');
  assert.equal(aparenciaDaNotificacao({ modulo: 'crm', tipo: 'evento_falho' }), null);
  assert.equal(aparenciaDaNotificacao({ modulo: 'core', tipo: 'outro' }), null);
});

test('core/evento_falho nunca navega, nem com dados.rota', () => {
  const base = { modulo: 'core', tipo: 'evento_falho' };

  assert.equal(destinoDaNotificacao({ ...base, dados: {} }), null);
  assert.equal(destinoDaNotificacao({ ...base, dados: null }), null);
  assert.equal(destinoDaNotificacao({ ...base, dados: { rota: '/crm' } }), null);
});
