import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  dataDoEvento,
  FILTROS_DO_HISTORICO,
  itensDaLinhaDoTempo,
  podeVerLinhaDoTempo,
  rotuloDoTipo,
} from './historico-da-pessoa.js';

const ATENDIMENTO = ['atendimento.inbox'];

describe('linha do tempo da pessoa (S2-E04): regras de tela', () => {
  it('filtros cobrem os seis tipos do back, mais "Tudo"', () => {
    const valores = FILTROS_DO_HISTORICO.map((f) => f.valor);

    assert.deepEqual(valores, [
      '',
      'conversa',
      'transbordo',
      'atividade',
      'agendamento',
      'orcamento',
      'formulario',
    ]);

    assert.equal(rotuloDoTipo('orcamento'), 'Orçamentos');
    assert.equal(rotuloDoTipo('desconhecido'), 'Evento');
  });

  it('aba visível só para DONO e OPERADOR com a caixa de entrada', () => {
    assert.equal(podeVerLinhaDoTempo(null), false);
    assert.equal(podeVerLinhaDoTempo({ role: 'DONO', featuresAtivas: ATENDIMENTO }), true);
    assert.equal(podeVerLinhaDoTempo({ role: 'OPERADOR', featuresAtivas: ATENDIMENTO }), true);
    assert.equal(podeVerLinhaDoTempo({ role: 'OPERADOR', featuresAtivas: [] }), false);
    assert.equal(podeVerLinhaDoTempo({ role: 'VENDEDOR', featuresAtivas: ATENDIMENTO }), false);
  });

  it('data inválida vira vazio; data válida sai formatada', () => {
    assert.equal(dataDoEvento(null), '');
    assert.equal(dataDoEvento('nao é data'), '');
    assert.notEqual(dataDoEvento('2026-03-01T12:00:00.000Z'), '');
  });

  it('junta as páginas carregadas na ordem recebida', () => {
    const itens = itensDaLinhaDoTempo([
      { itens: [{ id: 1 }, { id: 2 }], proximoCursor: 'a' },
      { itens: [{ id: 3 }], proximoCursor: null },
    ]);

    assert.deepEqual(
      itens.map((i) => i.id),
      [1, 2, 3],
    );

    assert.deepEqual(itensDaLinhaDoTempo(undefined), []);
  });
});
