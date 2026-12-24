import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { arquivoDeCalendario } from './arquivo-de-calendario.js';

const evento = {
  titulo: 'Corte, barba; e pé',
  descricao: 'Com Bia.\nPara mudar, fale com a gente.',
  inicio: '2030-03-11T11:00:00.000Z',
  duracaoMinutos: 90,
  id: 'rec1-1@matiz',
  agora: Date.parse('2030-03-01T10:20:30.456Z'),
};

describe('arquivo de calendário', () => {
  it('traz início e fim em UTC e escapa os sinais do formato', () => {
    const linhas = arquivoDeCalendario(evento).split('\r\n');

    assert.equal(linhas[0], 'BEGIN:VCALENDAR');
    assert.ok(linhas.includes('DTSTAMP:20300301T102030Z'));
    assert.ok(linhas.includes('DTSTART:20300311T110000Z'));
    assert.ok(linhas.includes('DTEND:20300311T123000Z'));
    assert.ok(linhas.includes('SUMMARY:Corte\\, barba\\; e pé'));
    assert.ok(linhas.includes('DESCRIPTION:Com Bia.\\nPara mudar\\, fale com a gente.'));
    assert.equal(linhas.at(-2), 'END:VCALENDAR');
  });

  it('dobra a linha longa sem passar de 75 bytes nem partir uma letra', () => {
    const titulo = 'Avaliação é '.repeat(20);
    const arquivo = arquivoDeCalendario({ ...evento, titulo });

    for (const linha of arquivo.split('\r\n')) {
      assert.ok(new TextEncoder().encode(linha).length <= 75);
    }

    assert.ok(arquivo.replaceAll('\r\n ', '').includes(`SUMMARY:${titulo}`));
  });
});
