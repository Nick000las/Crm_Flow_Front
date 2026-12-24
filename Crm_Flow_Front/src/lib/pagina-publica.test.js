import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  ehFormularioPublico,
  ehLinkDeConvite,
  ehLinkDeLembrete,
  ehPaginaDeStatus,
  ehPaginaPublica,
} from './pagina-publica.js';

test('formulário e status são públicos; o resto não', () => {
  assert.equal(ehPaginaPublica('/f/abc'), true);
  assert.equal(ehPaginaPublica('/status'), true);
  assert.equal(ehPaginaPublica('/status/incidentes/1'), true);
  assert.equal(ehPaginaPublica('/statusx'), false);
  assert.equal(ehPaginaPublica('/crm'), false);
  assert.equal(ehFormularioPublico('/status'), false);
  assert.equal(ehPaginaDeStatus('/f/abc'), false);
});

test('o convite para a equipe é público', () => {
  assert.equal(ehPaginaPublica('/convite'), true);
  assert.equal(ehLinkDeConvite('/convite/'), true);
  assert.equal(ehPaginaPublica('/convites'), false);
  assert.equal(ehPaginaPublica('/configuracoes/equipe'), false);
});

test('o descadastro dos lembretes de tarefa é público', () => {
  assert.equal(ehPaginaPublica('/lembretes/descadastro'), true);
  assert.equal(ehLinkDeLembrete('/lembretes/descadastro'), true);
  assert.equal(ehPaginaPublica('/lembretes'), false);
  assert.equal(ehLinkDeLembrete('/crm/configuracoes/lembretes'), false);
});
