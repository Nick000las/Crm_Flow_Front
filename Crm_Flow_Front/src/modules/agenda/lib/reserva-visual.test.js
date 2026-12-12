import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { classesDoEstado, faixaDeHoras, rotuloDaReserva, textoDoEstado } from './reserva-visual.js';

const RESERVA = {
  estado: 'confirmada',
  pessoaNome: 'Maria',
  servicoNome: 'Consulta',
  recursoNome: 'Dra. Ana',
  inicio: '2026-03-10T12:00:00.000Z',
  fim: '2026-03-10T13:00:00.000Z',
  motivoCancelamento: null,
};

describe('reserva na tela', () => {
  it('cada estado tem cor própria; a cancelada fica esmaecida e riscada', () => {
    const confirmada = classesDoEstado(RESERVA);
    const pendente = classesDoEstado({ estado: 'pendente_confirmacao' });
    const cancelada = classesDoEstado({ estado: 'cancelada' });

    assert.equal(new Set([confirmada, pendente, cancelada]).size, 3);
    assert.match(cancelada, /line-through/);
  });

  it('o estado vira texto e a cancelada diz quem cancelou', () => {
    assert.equal(textoDoEstado(RESERVA), 'Confirmado');
    assert.equal(textoDoEstado({ estado: 'pendente_confirmacao' }), 'Aguardando confirmação');

    assert.equal(
      textoDoEstado({ estado: 'cancelada', motivoCancelamento: 'cliente' }),
      'Cancelado a pedido do cliente',
    );

    assert.equal(textoDoEstado({ estado: 'cancelada', motivoCancelamento: null }), 'Cancelado');
  });

  it('o rótulo do leitor de tela traz quem, o quê, quando, com quem e a situação, no fuso', () => {
    assert.equal(
      rotuloDaReserva(RESERVA, 'America/Sao_Paulo'),
      'Maria, Consulta, das 09:00 às 10:00, com Dra. Ana, Confirmado',
    );

    assert.match(
      rotuloDaReserva({ ...RESERVA, pessoaNome: null }, 'America/Sao_Paulo'),
      /^Cliente,/,
    );

    assert.equal(faixaDeHoras(RESERVA, 'America/Sao_Paulo'), '09:00 – 10:00');
  });
});
