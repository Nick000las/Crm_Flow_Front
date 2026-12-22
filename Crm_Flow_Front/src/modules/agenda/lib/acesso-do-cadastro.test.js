import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { podeConfigurarAAgenda } from './acesso-do-cadastro.js';

const COM_AGENDA = { modulosAtivos: ['crm', 'agenda'], featuresAtivas: ['agenda.base'] };

describe('quem configura o cadastro da agenda', () => {
  it('DONO e MASTER configuram (como o back); OPERADOR e BOT só leem', () => {
    assert.equal(podeConfigurarAAgenda({ ...COM_AGENDA, role: 'DONO' }), true);
    assert.equal(podeConfigurarAAgenda({ ...COM_AGENDA, role: 'MASTER' }), true);
    assert.equal(podeConfigurarAAgenda({ ...COM_AGENDA, role: 'OPERADOR' }), false);
    assert.equal(podeConfigurarAAgenda({ ...COM_AGENDA, role: 'BOT' }), false);
  });

  it('sem o módulo, a flag ou a sessão, ninguém configura', () => {
    assert.equal(
      podeConfigurarAAgenda({ ...COM_AGENDA, role: 'DONO', modulosAtivos: ['crm'] }),
      false,
    );

    assert.equal(podeConfigurarAAgenda({ ...COM_AGENDA, role: 'DONO', featuresAtivas: [] }), false);
    assert.equal(podeConfigurarAAgenda(null), false);
  });
});
