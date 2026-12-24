import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { passosDoCadastro, proximoPasso } from './passos-do-cadastro.js';

const feitos = (cadastro) => passosDoCadastro(cadastro).map(({ feito }) => feito);
const bia = { id: 'bia', ativo: true };
const caio = { id: 'caio', ativo: true };
const consulta = { ativo: true, recursoIds: ['bia'] };

describe('passos do cadastro da agenda', () => {
  it('um recurso ativo sozinho não termina o cadastro', () => {
    const passos = passosDoCadastro({ recursos: [bia], servicos: [], comExpediente: [] });

    assert.deepEqual(
      passos.map(({ feito }) => feito),
      [true, false, false],
    );

    assert.equal(proximoPasso(passos).aba, 'servicos');
  });

  it('recurso inativo e serviço sem ninguém ativo não contam', () => {
    assert.deepEqual(
      feitos({
        recursos: [{ id: 'bia', ativo: false }, caio],
        servicos: [consulta, { ativo: false, recursoIds: ['caio'] }],
        comExpediente: [],
      }),
      [true, false, false],
    );
  });

  it('o expediente precisa ser de quem atende o serviço', () => {
    const cadastro = { recursos: [bia, caio], servicos: [consulta] };

    assert.deepEqual(feitos({ ...cadastro, comExpediente: ['caio'] }), [true, true, false]);
    assert.deepEqual(feitos({ ...cadastro, comExpediente: ['bia'] }), [true, true, true]);
    assert.equal(proximoPasso(passosDoCadastro({ ...cadastro, comExpediente: ['bia'] })), null);
  });
});
