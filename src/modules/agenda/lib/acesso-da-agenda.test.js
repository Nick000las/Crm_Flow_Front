import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { podeEditarNaAgenda, podeVerATelaDaAgenda } from './acesso-da-agenda.js';

const COM_AGENDA = { modulosAtivos: ['crm', 'agenda'], featuresAtivas: ['agenda.base'] };

describe('acesso à tela da agenda', () => {
  it('DONO, OPERADOR e MASTER veem; BOT não', () => {
    for (const role of ['DONO', 'OPERADOR', 'MASTER']) {
      assert.equal(podeVerATelaDaAgenda({ ...COM_AGENDA, role }), true, role);
    }

    assert.equal(podeVerATelaDaAgenda({ ...COM_AGENDA, role: 'BOT' }), false);
  });

  it('sem o módulo contratado ou sem a flag, a tela some', () => {
    assert.equal(
      podeVerATelaDaAgenda({ ...COM_AGENDA, role: 'DONO', modulosAtivos: ['crm'] }),
      false,
    );

    assert.equal(podeVerATelaDaAgenda({ ...COM_AGENDA, role: 'DONO', featuresAtivas: [] }), false);
    assert.equal(podeVerATelaDaAgenda(null), false);
  });

  it('só DONO e OPERADOR editam; o MASTER só lê', () => {
    assert.equal(podeEditarNaAgenda({ ...COM_AGENDA, role: 'DONO' }), true);
    assert.equal(podeEditarNaAgenda({ ...COM_AGENDA, role: 'OPERADOR' }), true);
    assert.equal(podeEditarNaAgenda({ ...COM_AGENDA, role: 'MASTER' }), false);
    assert.equal(podeEditarNaAgenda({ role: 'DONO', modulosAtivos: ['crm'] }), false);
  });
});
