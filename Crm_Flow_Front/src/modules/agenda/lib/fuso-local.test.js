import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { instanteLocal, minutosEntre, partesLocais } from './fuso-local.js';

describe('instanteLocal', () => {
  it('converte o horário de Brasília (UTC-3) para o instante em UTC', () => {
    assert.equal(
      instanteLocal('2026-07-01', '00:00', 'America/Sao_Paulo'),
      '2026-07-01T03:00:00.000Z',
    );

    assert.equal(
      instanteLocal('2026-07-01', '23:30', 'America/Sao_Paulo'),
      '2026-07-02T02:30:00.000Z',
    );
  });

  it('respeita o horário de verão do fuso (Nova York muda de -5 para -4)', () => {
    assert.equal(
      instanteLocal('2026-03-07', '12:00', 'America/New_York'),
      '2026-03-07T17:00:00.000Z',
    );

    assert.equal(
      instanteLocal('2026-03-09', '12:00', 'America/New_York'),
      '2026-03-09T16:00:00.000Z',
    );
  });

  it('rejeita data ou hora que não existem', () => {
    assert.equal(instanteLocal('2026-02-30', '10:00', 'America/Sao_Paulo'), null);
    assert.equal(instanteLocal('2026-02-10', '25:00', 'America/Sao_Paulo'), null);
    assert.equal(instanteLocal('', '10:00', 'America/Sao_Paulo'), null);
    assert.equal(instanteLocal('2026-02-10', '', 'America/Sao_Paulo'), null);
  });

  it('fuso inválido cai no padrão em vez de lançar', () => {
    assert.equal(instanteLocal('2026-07-01', '00:00', 'Marte/Olimpo'), '2026-07-01T03:00:00.000Z');
  });
});

describe('partesLocais', () => {
  it('devolve a data e a hora do relógio do fuso', () => {
    assert.deepEqual(partesLocais('2026-07-01T03:00:00.000Z', 'America/Sao_Paulo'), {
      data: '2026-07-01',
      hora: '00:00',
    });

    assert.deepEqual(partesLocais('2026-07-02T02:30:00Z', 'America/Sao_Paulo'), {
      data: '2026-07-01',
      hora: '23:30',
    });
  });

  it('é a inversa de instanteLocal', () => {
    const instante = instanteLocal('2026-11-15', '08:45', 'America/Manaus');

    assert.deepEqual(partesLocais(instante, 'America/Manaus'), {
      data: '2026-11-15',
      hora: '08:45',
    });
  });
});

describe('minutosEntre', () => {
  it('conta minutos entre dois instantes', () => {
    assert.equal(minutosEntre('2026-07-01T03:00:00Z', '2026-07-01T04:30:00Z'), 90);
  });
});
